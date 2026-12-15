import "server-only";
import type { Prisma } from "@prisma/client";
import { DomainError } from "@/shared/errors";
import { fitsCapacity, sameCity, supports } from "@/shared/matching";
import { quotationTotal } from "@/shared/money";
import { bookingMilestone } from "@/shared/state";
import type { SessionUser } from "../auth";
import { db, lockRequest, tx, type Tx } from "../db";
import type { QuotationItemInput } from "../schemas";
import { petDto } from "./pets";

const jobInclude = {
  category: true,
  owner: { select: { user_id: true, display_name: true } },
  target_listing: true,
  pets: { include: { pet: { include: { media: { orderBy: { uploaded_at: "asc" as const } } } } } },
  quotations: { include: { items: true, listing: { select: { backer_id: true, title: true } } } },
  booking: { include: { review: true, quotation: { select: { listing: { select: { backer_id: true } } } } } },
  conversations: { select: { conversation_id: true, backer_id: true } },
  declines: { select: { backer_id: true } },
} satisfies Prisma.ServiceRequestInclude;
type JobRow = Prisma.ServiceRequestGetPayload<{ include: typeof jobInclude }>;

// Hidden listings leave the directory but keep receiving jobs; paused ones do not (UC-24).
const listingInclude = { category: true, pet_policies: true, rates: { orderBy: { amount: "asc" as const } } } satisfies Prisma.ServiceListingInclude;
type ListingRow = Prisma.ServiceListingGetPayload<{ include: typeof listingInclude }>;
const activeListings = (t: Tx, where: Prisma.ServiceListingWhereInput) =>
  t.serviceListing.findMany({ where: { ...where, display_status: { in: ["Listed", "Hidden"] } }, include: listingInclude });

type Occupancy = { listing_id: string; starts_at: Date; ends_at: Date; pets: number };
/** `withHolds` also counts bookings whose payment is still being processed, so two payments cannot take the last place. */
export async function occupancy(t: Tx, listingIds: string[], withHolds = false): Promise<Occupancy[]> {
  const rows = await t.booking.findMany({
    where: {
      quotation: { listing_id: { in: listingIds } },
      OR: [{ status: "Confirmed" }, ...(withHolds ? [{ status: "PendingPayment", payments: { some: { status: "Pending" } } }] : [])],
    },
    select: { starts_at: true, ends_at: true, quotation: { select: { listing_id: true } }, request: { select: { _count: { select: { pets: true } } } } },
  });
  return rows.map((b) => ({ listing_id: b.quotation.listing_id, starts_at: b.starts_at, ends_at: b.ends_at, pets: b.request._count.pets }));
}

/** UC-11 step 3: skills, location and availability. */
function listingMatches(l: ListingRow, r: JobRow, busy: Occupancy[]): boolean {
  return (
    l.category_id === r.category_id &&
    sameCity(l.public_location, r.service_location ?? "") &&
    r.pets.every((p) => supports(l.pet_policies, p.pet)) &&
    fitsCapacity(l.capacity, r.pets.length, { starts_at: r.starts_at!, ends_at: r.ends_at! }, busy.filter((b) => b.listing_id === l.listing_id))
  );
}

const hasQuoted = (r: JobRow, backerId: string) => r.quotations.some((q) => q.listing.backer_id === backerId);
const hasDeclined = (r: JobRow, backerId: string) => r.declines.some((d) => d.backer_id === backerId);

/** A general request is visible to matched Backers; a directed one only to the selected Backer. */
function usableListings(r: JobRow, backerId: string, listings: ListingRow[], busy: Occupancy[]): ListingRow[] {
  if (r.owner_id === backerId || r.status !== "Submitted" || hasDeclined(r, backerId)) return [];
  if (r.target_listing_id) return listings.filter((l) => l.listing_id === r.target_listing_id);
  return listings.filter((l) => listingMatches(l, r, busy));
}

export async function matchingBackerCount(requestId: string) {
  const r = await db.serviceRequest.findUniqueOrThrow({ where: { request_id: requestId }, include: jobInclude });
  const listings = await activeListings(db, { category_id: r.category_id, backer_id: { not: r.owner_id } });
  const busy = await occupancy(db, listings.map((l) => l.listing_id));
  return new Set(listings.filter((l) => listingMatches(l, r, busy)).map((l) => l.backer_id)).size;
}

export type JobStage = "available" | "negotiating" | "upcoming" | "hired" | "past";

function jobDto(r: JobRow, backerId: string) {
  const quotation = r.quotations.find((q) => q.listing.backer_id === backerId) ?? null;
  const ownBooking = r.booking?.confirmed_at && r.booking.quotation.listing.backer_id === backerId ? r.booking : null;

  let stage: JobStage = quotation ? "negotiating" : "available";
  if (ownBooking) stage = ownBooking.status !== "Confirmed" ? "past" : ownBooking.starts_at > new Date() ? "upcoming" : "hired";
  else if (r.status !== "Submitted") stage = "past";

  let label = "Available";
  if (ownBooking) label = bookingMilestone(ownBooking, Boolean(ownBooking.review));
  else if (r.status === "Hired") label = "Hired another Backer";
  else if (r.status === "Cancelled") label = "Cancelled";
  else if (quotation) label = quotation.status === "Sent" ? "Quote sent" : "Interested";

  return {
    requestId: r.request_id,
    stage,
    label,
    owner: { id: r.owner.user_id, name: r.owner.display_name },
    category: r.category.name,
    location: r.service_location!,
    startsAt: r.starts_at!,
    endsAt: r.ends_at!,
    pickupRequired: r.pickup_required!,
    notes: r.notes,
    requestStatus: r.status,
    directed: r.target_listing?.backer_id === backerId,
    submittedAt: r.submitted_at!,
    pets: r.pets.map((p) => petDto(p.pet)),
    quotation: quotation && {
      id: quotation.quotation_id,
      listingId: quotation.listing_id,
      listingTitle: quotation.listing.title,
      status: quotation.status,
      currency: quotation.currency,
      total: quotationTotal(quotation.items, quotation.currency),
      items: quotation.items.map((i) => ({ itemType: i.item_type, unit: i.unit, quantity: i.quantity.toString(), unitAmount: i.unit_amount.toFixed(2) })),
      // Section 3.6: items are fixed once a booking references the quotation.
      editable: r.status === "Submitted" && r.booking?.quotation_id !== quotation.quotation_id,
    },
    bookingId: ownBooking?.booking_id ?? null,
    conversationId: r.conversations.find((c) => c.backer_id === backerId)?.conversation_id ?? null,
  };
}
export type JobDto = ReturnType<typeof jobDto>;

// ── UC-29 ──

export async function listJobs(user: SessionUser): Promise<JobDto[]> {
  const listings = await activeListings(db, { backer_id: user.id });
  const rows = await db.serviceRequest.findMany({
    where: {
      owner_id: { not: user.id },
      OR: [
        { status: "Submitted", category_id: { in: listings.map((l) => l.category_id) } },
        { quotations: { some: { listing: { backer_id: user.id } } } },
      ],
    },
    include: jobInclude,
    orderBy: { submitted_at: "desc" },
  });
  const busy = await occupancy(db, listings.map((l) => l.listing_id));
  return rows.filter((r) => hasQuoted(r, user.id) || usableListings(r, user.id, listings, busy).length > 0).map((r) => jobDto(r, user.id));
}

async function loadJob(t: Tx, backerId: string, requestId: string) {
  const r = await t.serviceRequest.findUnique({ where: { request_id: requestId }, include: jobInclude });
  const missing = new DomainError("NOT_FOUND", "This job was not found or is no longer available to you.");
  if (!r || r.status === "Draft" || r.owner_id === backerId) throw missing;
  const listings = await activeListings(t, { backer_id: backerId });
  const usable = usableListings(r, backerId, listings, await occupancy(t, listings.map((l) => l.listing_id)));
  if (!usable.length && !hasQuoted(r, backerId) && r.target_listing?.backer_id !== backerId) throw missing;
  return { r, usable };
}

export const canViewJob = (backerId: string, requestId: string) =>
  loadJob(db, backerId, requestId).then(
    () => true,
    () => false,
  );

export async function getJob(user: SessionUser, requestId: string) {
  const { r, usable } = await loadJob(db, user.id, requestId);
  const declined = hasDeclined(r, user.id);
  const listings = usable.map((l) => ({
    id: l.listing_id,
    title: l.title,
    currency: l.rates[0]?.currency ?? "VND",
    rates: l.rates.map((x) => ({ label: x.rate_label, amount: x.amount.toFixed(2), unit: x.unit })),
    concerns: [
      ...r.pets.filter((p) => !supports(l.pet_policies, p.pet)).map((p) => `${p.pet.name} is outside the pets this listing accepts.`),
      ...(l.capacity !== null && r.pets.length > l.capacity ? [`This listing takes up to ${l.capacity} pet${l.capacity > 1 ? "s" : ""}.`] : []),
    ],
  }));
  return { ...jobDto(r, user.id), declined, canRespond: r.status === "Submitted" && !declined && usable.length > 0, listings };
}
export type JobDetail = Awaited<ReturnType<typeof getJob>>;

// ── UC-30 Send and manage quotation (SEQ-02) ──

const itemRows = (items: QuotationItemInput[]) => items.map((i) => ({ item_type: i.itemType, unit: i.unit, quantity: i.quantity, unit_amount: i.unitAmount }));

async function respondable(t: Tx, user: SessionUser, requestId: string, listingId?: string) {
  await lockRequest(t, requestId);
  const { r, usable } = await loadJob(t, user.id, requestId);
  if (r.status !== "Submitted") {
    throw new DomainError("INVALID_STATE", r.status === "Cancelled" ? "The owner cancelled this request, so it no longer accepts responses." : "This request has already been booked.");
  }
  if (hasDeclined(r, user.id)) throw new DomainError("INVALID_STATE", "You declined this job.");
  const quotation = r.quotations.find((q) => q.listing.backer_id === user.id) ?? null;
  return { quotation, listing: listingId ? usable.find((l) => l.listing_id === listingId) : usable[0] };
}

/** "I AM INTERESTED": recorded as a Draft quotation the owner cannot see yet (BR-04, R-02). */
export async function expressInterest(user: SessionUser, requestId: string) {
  return tx(async (t) => {
    const { quotation, listing } = await respondable(t, user, requestId);
    if (quotation) return { quotationId: quotation.quotation_id };
    if (!listing) throw new DomainError("RULE", "None of your active listings fits this request.");
    const q = await t.quotation.create({
      data: { request_id: requestId, listing_id: listing.listing_id, status: "Draft", currency: listing.rates[0]?.currency ?? "VND" },
    });
    return { quotationId: q.quotation_id };
  });
}

export async function sendQuotation(user: SessionUser, requestId: string, input: { listingId: string; items: QuotationItemInput[] }) {
  return tx(async (t) => {
    const { quotation, listing } = await respondable(t, user, requestId, input.listingId);
    if (quotation && quotation.status !== "Draft") throw new DomainError("CONFLICT", "You already sent a quotation for this job. Edit it instead.");
    if (!listing) throw new DomainError("RULE", "This listing does not fit the request.", { listingId: "Choose another listing." });
    const data = { listing_id: listing.listing_id, currency: listing.rates[0]?.currency ?? "VND", status: "Sent", sent_at: new Date() };
    if (quotation) await t.quotationItem.deleteMany({ where: { quotation_id: quotation.quotation_id } });
    const q = quotation
      ? await t.quotation.update({ where: { quotation_id: quotation.quotation_id }, data: { ...data, items: { create: itemRows(input.items) } } })
      : await t.quotation.create({ data: { request_id: requestId, ...data, items: { create: itemRows(input.items) } } });
    const key = { request_id: requestId, backer_id: user.id };
    const c = await t.conversation.upsert({ where: { request_id_backer_id: key }, create: key, update: {} });
    return { quotationId: q.quotation_id, conversationId: c.conversation_id };
  });
}

/** BR-05 and R-02: only before hiring, and not while a booking references the quotation. */
export async function editQuotation(user: SessionUser, quotationId: string, items: QuotationItemInput[]) {
  const found = await db.quotation.findFirst({ where: { quotation_id: quotationId, listing: { backer_id: user.id } } });
  if (!found) throw new DomainError("NOT_FOUND", "This quotation was not found.");
  return tx(async (t) => {
    await lockRequest(t, found.request_id);
    const q = await t.quotation.findUniqueOrThrow({ where: { quotation_id: quotationId }, include: { request: { include: { booking: true } } } });
    if (q.request.status === "Cancelled") throw new DomainError("INVALID_STATE", "The request was cancelled, so this quotation can no longer be edited.");
    if (q.request.status !== "Submitted") throw new DomainError("INVALID_STATE", "The owner has hired a Backer, so this quotation can no longer be edited.");
    if (q.request.booking?.quotation_id === quotationId) throw new DomainError("INVALID_STATE", "The owner has started paying for this quotation, so its items are fixed.");
    if (q.status !== "Sent") throw new DomainError("INVALID_STATE", "Send the quotation before editing it.");
    await t.quotationItem.deleteMany({ where: { quotation_id: quotationId } });
    await t.quotation.update({ where: { quotation_id: quotationId }, data: { sent_at: new Date(), items: { create: itemRows(items) } } });
    return { quotationId };
  });
}

// ── UC-31 ──

export async function declineJob(user: SessionUser, requestId: string) {
  return tx(async (t) => {
    const { quotation } = await respondable(t, user, requestId);
    if (quotation && quotation.status !== "Draft") throw new DomainError("INVALID_STATE", "You already sent a quotation for this job, so it can no longer be declined.");
    if (quotation) await t.quotation.delete({ where: { quotation_id: quotation.quotation_id } });
    await t.jobDecline.create({ data: { request_id: requestId, backer_id: user.id } });
    return { declined: true };
  });
}
