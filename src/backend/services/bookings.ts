import "server-only";
import { Prisma } from "@prisma/client";
import { canClose, canComplete, canPostUpdate, canReportDispute, cancellationOutcome, hasStarted, type CancelReason } from "@/shared/booking-policy";
import { ENQUIRY } from "@/shared/constants";
import { DomainError } from "@/shared/errors";
import { fitsCapacity, listingProblem } from "@/shared/matching";
import { quotationTotal } from "@/shared/money";
import { bookingMilestone, transition } from "@/shared/state";
import type { SessionUser } from "../auth";
import { db, lockListing, lockRequest, tx, type Tx } from "../db";
import { assertUsableRefs } from "../media";
import { processPayment, type GatewayOutcome } from "../payment-gateway";
import { occupancy } from "./jobs";
import { petDto } from "./pets";

const itemDto = (i: { quote_item_id: string; item_type: string; unit: string | null; quantity: Prisma.Decimal; unit_amount: Prisma.Decimal }) => ({
  id: i.quote_item_id,
  itemType: i.item_type,
  unit: i.unit,
  quantity: i.quantity.toString(),
  unitAmount: i.unit_amount.toFixed(2),
});

type PaymentRow = { quotation_id: string | null; quotation_version: number | null; payment_id: string; amount: Prisma.Decimal; currency: string; status: string; created_at: Date; resolved_at: Date | null; external_ref: string | null };
const paymentDto = (p: PaymentRow) => ({
  id: p.payment_id,
  quotationId: p.quotation_id,
  version: p.quotation_version,
  amount: p.amount.toFixed(2),
  currency: p.currency,
  status: p.status,
  createdAt: p.created_at,
  resolvedAt: p.resolved_at,
  reference: p.external_ref,
});
export type PaymentDto = ReturnType<typeof paymentDto>;

// ── UC-14 Book Service and Pay (SEQ-03) ──

const quoteInclude = {
  items: true,
  listing: { include: { pet_policies: true, backer: { include: { user: true } } } },
  request: {
    include: {
      category: true,
      booking: { include: { payments: { orderBy: { created_at: "asc" as const } } } },
      pets: { include: { pet: { include: { media: { orderBy: { uploaded_at: "asc" as const } } } } } },
    },
  },
} satisfies Prisma.QuotationInclude;

async function ownQuotation(t: Tx, user: SessionUser, quotationId: string) {
  const q = await t.quotation.findFirst({
    where: { quotation_id: quotationId, status: { not: "Draft" }, request: { owner_id: user.id } },
    include: quoteInclude,
  });
  if (!q) throw new DomainError("NOT_FOUND", "This quotation was not found.");
  return { ...q, items: q.items.filter((i) => i.version === q.version) };
}

/** Book It: the charge review shown before any booking record exists. */
export async function getCheckout(user: SessionUser, quotationId: string) {
  const q = await ownQuotation(db, user, quotationId);
  const r = q.request;
  return {
    quotationId,
    version: q.version,
    requestId: r.request_id,
    requestStatus: r.status,
    category: r.category.name,
    startsAt: r.starts_at!,
    endsAt: r.ends_at!,
    location: r.service_location!,
    pickupRequired: r.pickup_required!,
    pets: r.pets.map((p) => petDto(p.pet)),
    backer: { id: q.listing.backer_id, name: q.listing.backer.user.display_name },
    listing: { id: q.listing_id, title: q.listing.title },
    currency: q.currency,
    total: quotationTotal(q.items, q.currency),
    items: q.items.map(itemDto),
    bookingId: r.booking?.booking_id ?? null,
    payments: (r.booking?.payments ?? []).map(paymentDto),
  };
}
export type Checkout = Awaited<ReturnType<typeof getCheckout>>;

type PayInput = { attemptKey: string; method: string; outcome: GatewayOutcome; expectedAmount: string; expectedVersion: number };

export async function payForQuotation(user: SessionUser, quotationId: string, input: PayInput) {
  const first = await ownQuotation(db, user, quotationId);
  const expectedAmount = new Prisma.Decimal(input.expectedAmount);

  // 1. Create or reuse the pending booking and record the attempt before calling the gateway.
  const attempt = await tx(async (t) => {
    await lockRequest(t, first.request_id);
    const repeated = await t.payment.findUnique({ where: { attempt_key: input.attemptKey }, include: { booking: true } });
    if (repeated) {
      if (repeated.booking.request_id !== first.request_id) throw new DomainError("CONFLICT", "This payment attempt belongs to another booking.");
      if (repeated.quotation_id !== quotationId || repeated.quotation_version !== input.expectedVersion || !repeated.amount.equals(expectedAmount)) {
        throw new DomainError("CONFLICT", "This attempt key is already in use for different charges.");
      }
      return { id: repeated.payment_id, repeated: true };
    }

    await lockListing(t, first.listing_id);
    const q = await ownQuotation(t, user, quotationId);
    const r = q.request;
    if (r.status === "Hired") throw new DomainError("INVALID_STATE", "This request is already booked and paid.");
    if (r.status !== "Submitted") throw new DomainError("INVALID_STATE", "This request was cancelled and can no longer be booked.");
    if (r.ends_at! <= new Date()) throw new DomainError("RULE", "The requested dates have passed. Create a new request.");
    const reason = listingProblem(q.listing, r);
    if (reason) throw new DomainError("RULE", reason);
    if (r.target_listing_id && q.listing_id !== r.target_listing_id) throw new DomainError("RULE", "This quotation is for a different listing.");
    const total = quotationTotal(q.items, q.currency);
    if (q.version !== input.expectedVersion || !expectedAmount.equals(total)) {
      throw new DomainError("CONFLICT", "The Backer changed this quotation while you were reviewing it. Check the new charges before paying.");
    }
    if (r.booking?.payments.some((p) => p.status === "Pending")) {
      throw new DomainError("RULE", "An earlier payment is still unresolved. Check its result before paying again.");
    }

    const busy = await occupancy(t, [q.listing_id], true);
    if (!fitsCapacity(q.listing.capacity, r.pets.length, { starts_at: r.starts_at!, ends_at: r.ends_at! }, busy)) {
      throw new DomainError("RULE", "This Backer is fully booked for these dates. Choose another quotation.");
    }

    // R-03: one booking per request. Choosing another Backer before paying moves the same pending booking.
    const selected = { quotation_id: quotationId, quotation_version: q.version };
    const snapshot = { ...selected, starts_at: r.starts_at!, ends_at: r.ends_at!, agreed_amount: total, currency: q.currency };
    const booking = r.booking
      ? await t.booking.update({ where: { booking_id: r.booking.booking_id }, data: snapshot })
      : await t.booking.create({ data: { request_id: r.request_id, status: "PendingPayment", ...snapshot } });
    const payment = await t.payment.create({
      data: { ...selected, booking_id: booking.booking_id, attempt_key: input.attemptKey, amount: total, currency: q.currency, status: "Pending" },
    });
    return { id: payment.payment_id, repeated: false };
  });

  // A repeated confirmation of the same attempt is processed once and simply reports its outcome.
  if (attempt.repeated) return paymentResult(attempt.id);

  // 2. Gateway call, outside any transaction.
  const result = await processPayment(input);
  if (result.outcome === "unresolved") return paymentResult(attempt.id);

  // 3. Record the outcome.
  return recordOutcome(attempt.id, result.outcome, result.externalRef);
}

/** Payment.recordOutcome(): payment, booking, request and quotation change together or not at all (R-04). */
async function recordOutcome(paymentId: string, outcome: "success" | "failure", externalRef: string) {
  const found = await db.payment.findUniqueOrThrow({ where: { payment_id: paymentId }, include: { booking: true } });
  await tx(async (t) => {
    await lockRequest(t, found.booking.request_id);
    const p = await t.payment.findUniqueOrThrow({
      where: { payment_id: paymentId },
      include: { booking: { include: { request: true, quotation: { include: { listing: true } } } } },
    });
    if (p.status !== "Pending") return;
    const now = new Date();
    const status = transition("payment", p.status, outcome === "success" ? "succeed" : "fail");
    await t.payment.update({ where: { payment_id: paymentId }, data: { status, resolved_at: now, external_ref: externalRef } });
    if (outcome === "failure") return;

    const b = p.booking;
    if (p.quotation_id !== b.quotation_id || p.quotation_version !== b.quotation_version || !p.amount.equals(b.agreed_amount) || p.currency !== b.currency) throw new DomainError("CONFLICT", "The payment does not match the booking.");
    await t.booking.update({ where: { booking_id: b.booking_id }, data: { status: transition("booking", b.status, "paymentSucceeds"), confirmed_at: now } });
    await t.serviceRequest.update({ where: { request_id: b.request_id }, data: { status: transition("request", b.request.status, "paymentSucceeds") } });
    // Reconciliation can succeed after a revision. Both parties must see the paid lines.
    await t.quotation.update({ where: { quotation_id: b.quotation_id }, data: { status: "Accepted", version: b.quotation_version } });
    const key = { request_id: b.request_id, backer_id: b.quotation.listing.backer_id };
    await t.conversation.upsert({ where: { request_id_backer_id: key }, create: key, update: {} });
  });
  return paymentResult(paymentId);
}

async function paymentResult(paymentId: string) {
  const p = await db.payment.findUniqueOrThrow({ where: { payment_id: paymentId }, include: { booking: { include: { request: true } } } });
  return { paymentId, paymentStatus: p.status, bookingId: p.booking_id, bookingStatus: p.booking.status, requestStatus: p.booking.request.status };
}

/** R-04: an unresolved attempt is reconciled before a new charge can be made. */
export async function reconcilePayment(user: SessionUser, paymentId: string, outcome: "success" | "failure") {
  const p = await db.payment.findFirst({ where: { payment_id: paymentId, booking: { request: { owner_id: user.id } } } });
  if (!p) throw new DomainError("NOT_FOUND", "This payment was not found.");
  if (p.status !== "Pending") return paymentResult(paymentId);
  const result = await processPayment({ method: "Reconciled", outcome });
  return recordOutcome(paymentId, outcome, result.externalRef);
}

// ── Booking details, visible to its two participants only ──

const bookingInclude = {
  request: {
    include: {
      category: true,
      owner: true,
      pets: { include: { pet: { include: { media: { orderBy: { uploaded_at: "asc" as const } } } } } },
      conversations: true,
    },
  },
  quotation: { include: { items: true, listing: { include: { backer: { include: { user: true } } } } } },
  payments: { orderBy: { created_at: "asc" as const } },
  review: true,
  care_updates: { orderBy: { recorded_at: "desc" as const } },
  enquiries: { orderBy: { created_at: "desc" as const } },
} satisfies Prisma.BookingInclude;
type BookingRow = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
type Role = "owner" | "backer";

async function participantBooking(t: Tx, user: SessionUser, id: string): Promise<{ b: BookingRow; role: Role }> {
  const b = await t.booking.findUnique({ where: { booking_id: id }, include: bookingInclude });
  const role: Role | null = b?.request.owner_id === user.id ? "owner" : b?.quotation.listing.backer_id === user.id ? "backer" : null;
  // Until payment succeeds the arrangement is unconfirmed and only the owner sees the pending record.
  if (!b || !role || (role === "backer" && !b.confirmed_at)) throw new DomainError("NOT_FOUND", "This booking was not found.");
  return { b, role };
}

// BR-07: only the booking Owner's notice about this very booking qualifies.
const disputeReported = (b: BookingRow) => b.enquiries.some((e) => e.enquiry_type === ENQUIRY.Dispute && e.booking_id === b.booking_id && e.user_id === b.request.owner_id);

export async function getBooking(user: SessionUser, id: string) {
  const { b, role } = await participantBooking(db, user, id);
  const now = new Date();
  const isOwner = role === "owner";
  const backer = b.quotation.listing.backer;
  const paid = b.payments.some((p) => p.status === "Succeeded");
  const decision = (d: { allowed: boolean; reason?: string }) => ({ allowed: d.allowed, reason: d.allowed ? null : (d.reason ?? null) });
  const never = { allowed: false };
  return {
    id: b.booking_id,
    role,
    requestId: b.request_id,
    quotationId: b.quotation_id,
    status: b.status,
    milestone: bookingMilestone(b, Boolean(b.review), now),
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    amount: b.agreed_amount.toFixed(2),
    currency: b.currency,
    createdAt: b.created_at,
    confirmedAt: b.confirmed_at,
    completedAt: b.completed_at,
    cancelledAt: b.cancelled_at,
    cancellationReason: b.cancellation_reason,
    category: b.request.category.name,
    location: b.request.service_location!,
    pickupRequired: b.request.pickup_required!,
    notes: b.request.notes,
    pets: b.request.pets.map((p) => petDto(p.pet)),
    owner: { id: b.request.owner_id, name: b.request.owner.display_name },
    backer: { id: backer.user_id, name: backer.user.display_name },
    listing: { id: b.quotation.listing_id, title: b.quotation.listing.title },
    quotationVersion: b.quotation_version,
    items: b.quotation.items.filter((i) => i.version === b.quotation_version).map(itemDto),
    payments: isOwner ? b.payments.map(paymentDto) : [],
    paid,
    review: b.review && { rating: b.review.rating, comment: b.review.comment, createdAt: b.review.created_at },
    updates: b.care_updates.map((u) => ({ id: u.care_update_id, body: u.body, mediaRef: u.media_ref, recordedAt: u.recorded_at })),
    conversationId: b.request.conversations.find((c) => c.backer_id === backer.user_id)?.conversation_id ?? null,
    started: hasStarted(b, now),
    ended: now >= b.ends_at,
    disputeReported: isOwner && disputeReported(b),
    can: {
      complete: decision(isOwner ? never : canComplete(b, now)),
      postUpdate: decision(isOwner ? never : canPostUpdate(b, now)),
      close: decision(isOwner ? canClose(b, now) : never),
      dispute: decision(isOwner ? canReportDispute(b, now) : never),
      cancel: decision({ allowed: b.status === "Confirmed" && paid, reason: "Only a paid, confirmed booking can be cancelled." }),
      refund: decision({ allowed: isOwner && paid }),
    },
  };
}
export type BookingDetail = Awaited<ReturnType<typeof getBooking>>;

/** Loads the booking under the request lock for a state change by one specific role. */
async function mutate<T>(user: SessionUser, id: string, required: Role | "any", fn: (t: Tx, b: BookingRow, role: Role) => Promise<T>) {
  const found = await participantBooking(db, user, id);
  return tx(async (t) => {
    await lockRequest(t, found.b.request_id);
    const { b, role } = await participantBooking(t, user, id);
    if (required !== "any" && required !== role) {
      throw new DomainError("FORBIDDEN", required === "backer" ? "Only the booked Backer can do this." : "Only the Pet Owner can do this.");
    }
    return fn(t, b, role);
  });
}

// ── UC-33 Complete Job (SEQ-04) ──

export async function completeJob(user: SessionUser, id: string) {
  return mutate(user, id, "backer", async (t, b) => {
    const d = canComplete(b);
    if (!d.allowed) throw new DomainError("INVALID_STATE", d.reason);
    const status = transition("booking", b.status, "complete");
    await t.booking.update({ where: { booking_id: id }, data: { status, completed_at: new Date() } });
    return { status };
  });
}

// ── UC-15 Close Booking and Review Backer (SEQ-04): closure and review are stored together ──

export async function closeBooking(user: SessionUser, id: string, input: { rating: number; comment: string | null }) {
  return mutate(user, id, "owner", async (t, b) => {
    const d = canClose(b);
    if (!d.allowed) throw new DomainError("INVALID_STATE", d.reason);
    const status = transition("booking", b.status, "close");
    await t.booking.update({ where: { booking_id: id }, data: { status, completed_at: b.completed_at ?? new Date() } });
    await t.review.create({ data: { booking_id: id, rating: input.rating, comment: input.comment } });
    return { status };
  });
}

// ── UC-17 Cancel Booking (SEQ-06) ──

export async function cancelBooking(user: SessionUser, id: string, input: { reason: CancelReason; details: string }) {
  return mutate(user, id, "any", async (t, b, role) => {
    if (!b.payments.some((p) => p.status === "Succeeded")) throw new DomainError("INVALID_STATE", "Only a paid, confirmed booking can be cancelled.");
    const outcome = cancellationOutcome(b, { requester: role, reason: input.reason, disputeReported: disputeReported(b) });
    if (!outcome.allowed) throw new DomainError(outcome.needsDispute ? "RULE" : "INVALID_STATE", outcome.reason);
    const status = transition("booking", b.status, "cancel");
    await t.booking.update({
      where: { booking_id: id },
      data: { status, cancelled_at: new Date(), cancellation_reason: `[${outcome.branch}] ${input.details}` },
    });
    return { status, treatment: outcome.treatment };
  });
}

// ── UC-32 Post Job Update ──

export async function postUpdate(user: SessionUser, id: string, input: { body: string; mediaRef?: string | null }) {
  return mutate(user, id, "backer", async (t, b) => {
    const d = canPostUpdate(b);
    if (!d.allowed) throw new DomainError("INVALID_STATE", d.reason);
    if (input.mediaRef) await assertUsableRefs(t, user, [input.mediaRef]);
    const u = await t.careUpdate.create({ data: { booking_id: id, body: input.body, media_ref: input.mediaRef ?? null } });
    return { id: u.care_update_id };
  });
}

/** Paid bookings of a Pet Owner, used as context for refund requests and disputes. */
export async function listPaidBookings(user: SessionUser) {
  const now = new Date();
  const rows = await db.booking.findMany({
    where: { request: { owner_id: user.id }, payments: { some: { status: "Succeeded" } } },
    include: { request: { include: { category: true } }, quotation: { include: { listing: { include: { backer: { include: { user: true } } } } } }, review: true },
    orderBy: { starts_at: "desc" },
  });
  return rows.map((b) => ({
    id: b.booking_id,
    milestone: bookingMilestone(b, Boolean(b.review), now),
    category: b.request.category.name,
    backerName: b.quotation.listing.backer.user.display_name,
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    canDispute: canReportDispute(b, now).allowed,
  }));
}
