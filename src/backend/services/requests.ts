import "server-only";
import type { Prisma } from "@prisma/client";
import { DomainError } from "@/shared/errors";
import { listingProblem } from "@/shared/matching";
import { fromCents, lineCents, quotationTotal } from "@/shared/money";
import { draftDateProblems, requestProblems } from "@/shared/request-rules";
import { requestReview } from "@/shared/request-review";
import { requestMilestone, transition } from "@/shared/state";
import type { SessionUser } from "../auth";
import { db, lockListing, lockRequest, tx, type Tx } from "../db";
import type { RequestDraftInput } from "../schemas";
import { matchingBackerCount } from "./jobs";
import { petDto } from "./pets";

const include = {
  category: true,
  target_listing: { include: { backer: { include: { user: true } } } },
  pets: { include: { pet: { include: { media: { orderBy: { uploaded_at: "asc" as const } } } } } },
  booking: { include: { review: true } },
  quotations: { where: { status: { not: "Draft" } }, select: { quotation_id: true } },
  declines: { select: { backer_id: true } },
} satisfies Prisma.ServiceRequestInclude;
type Row = Prisma.ServiceRequestGetPayload<{ include: typeof include }>;

function requestDto(r: Row) {
  const target = r.target_listing;
  return {
    id: r.request_id,
    category: r.category.name,
    status: r.status,
    milestone: requestMilestone(r.status, r.quotations.length),
    quotationCount: r.quotations.length,
    location: r.service_location,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    pickupRequired: r.pickup_required,
    notes: r.notes,
    createdAt: r.created_at,
    submittedAt: r.submitted_at,
    pets: r.pets.map((p) => petDto(p.pet)),
    target: target && {
      listingId: target.listing_id,
      title: target.title,
      backerId: target.backer_id,
      backerName: target.backer.user.display_name,
      declined: r.declines.some((d) => d.backer_id === target.backer_id),
    },
    booking: r.booking && { id: r.booking.booking_id, status: r.booking.status, startsAt: r.booking.starts_at, hasReview: Boolean(r.booking.review) },
  };
}
export type RequestDto = ReturnType<typeof requestDto>;

export async function listRequests(user: SessionUser) {
  const rows = await db.serviceRequest.findMany({ where: { owner_id: user.id }, include, orderBy: { created_at: "desc" } });
  return rows.map(requestDto);
}

async function ownRequest(t: Tx, user: SessionUser, id: string) {
  const row = await t.serviceRequest.findFirst({ where: { request_id: id, owner_id: user.id }, include });
  if (!row) throw new DomainError("NOT_FOUND", "This request was not found.");
  return row;
}

export async function getRequest(user: SessionUser, id: string) {
  return requestDto(await ownRequest(db, user, id));
}

/** UC-12. Quotations the owner has received, with what is needed to compare Backers. */
export async function getQuotations(user: SessionUser, requestId: string) {
  await ownRequest(db, user, requestId);
  const rows = await db.quotation.findMany({
    where: { request_id: requestId, status: { not: "Draft" } },
    include: { items: true, listing: { include: { backer: { include: { user: true } }, media: { orderBy: { sort_order: "asc" }, take: 1 } } } },
    orderBy: { sent_at: "asc" },
  });
  const conversations = await db.conversation.findMany({ where: { request_id: requestId } });
  return Promise.all(
    rows.map(async (q) => {
      const items = q.items.filter((i) => i.version === q.version);
      const rating = await db.review.aggregate({
        where: { booking: { quotation: { listing: { backer_id: q.listing.backer_id, display_status: { not: "Closed" } } } } },
        _avg: { rating: true },
        _count: true,
      });
      return {
        id: q.quotation_id,
        status: q.status,
        currency: q.currency,
        sentAt: q.sent_at,
        version: q.version,
        total: quotationTotal(items, q.currency),
        items: items.map((i) => ({ id: i.quote_item_id, itemType: i.item_type, unit: i.unit, quantity: i.quantity.toString(), unitAmount: i.unit_amount.toFixed(2), lineTotal: fromCents(lineCents(i.quantity, i.unit_amount, q.currency)) })),
        listing: { id: q.listing_id, title: q.listing.title, photo: q.listing.media[0]?.object_ref ?? null, status: q.listing.display_status },
        backer: { id: q.listing.backer_id, name: q.listing.backer.user.display_name },
        rating: { average: rating._avg.rating ?? 0, count: rating._count },
        conversationId: conversations.find((c) => c.backer_id === q.listing.backer_id)?.conversation_id ?? null,
      };
    }),
  );
}
export type OwnerQuotation = Awaited<ReturnType<typeof getQuotations>>[number];

// ── UC-10 Prepare ──

async function assertTarget(t: Tx, user: SessionUser, listingId: string, category: string) {
  // Serialize with Hide/Pause/Close and read the status after acquiring the lock.
  await lockListing(t, listingId);
  const listing = await t.serviceListing.findUnique({ where: { listing_id: listingId }, include: { category: true, pet_policies: true } });
  if (!listing || listing.display_status !== "Listed") {
    throw new DomainError("RULE", "This listing is not accepting new requests.", { targetListingId: "This listing is not accepting new requests." });
  }
  if (listing.backer_id === user.id) throw new DomainError("RULE", "You cannot send a request to your own listing.");
  if (listing.category.name !== category) throw new DomainError("RULE", "The selected listing does not offer this service type.");
  return listing;
}

async function assertOwnPets(t: Tx, user: SessionUser, petIds: string[]) {
  const owned = await t.pet.count({ where: { pet_id: { in: petIds }, owner_id: user.id, archived_at: null } });
  if (owned !== new Set(petIds).size) {
    throw new DomainError("FORBIDDEN", "You can only select pets from your own profile.", { petIds: "Select pets from your own profile." });
  }
}

async function applyDraft(t: Tx, user: SessionUser, id: string, input: RequestDraftInput, stored?: { starts_at: Date | null; ends_at: Date | null }) {
  if (input.startsAt !== undefined || input.endsAt !== undefined) {
    const problems = draftDateProblems(input.startsAt !== undefined ? input.startsAt : stored?.starts_at ?? null, input.endsAt !== undefined ? input.endsAt : stored?.ends_at ?? null);
    if (Object.keys(problems).length) throw new DomainError("VALIDATION", Object.values(problems)[0], problems);
  }
  if (input.petIds) {
    await assertOwnPets(t, user, input.petIds);
    await t.requestPet.deleteMany({ where: { request_id: id } });
    await t.requestPet.createMany({ data: [...new Set(input.petIds)].map((pet_id) => ({ request_id: id, pet_id })) });
  }
  await t.serviceRequest.update({
    where: { request_id: id },
    data: { service_location: input.location, starts_at: input.startsAt, ends_at: input.endsAt, notes: input.notes, pickup_required: input.pickupRequired },
  });
}

export async function createDraft(user: SessionUser, input: RequestDraftInput) {
  const name = input.category;
  if (!name) throw new DomainError("VALIDATION", "Choose a service type.", { category: "Choose a service type." });
  return tx(async (t) => {
    if (input.targetListingId) await assertTarget(t, user, input.targetListingId, name);
    const category = await t.serviceCategory.findUniqueOrThrow({ where: { name } });
    const r = await t.serviceRequest.create({
      data: { owner_id: user.id, category_id: category.category_id, target_listing_id: input.targetListingId ?? null, status: "Draft" },
    });
    await applyDraft(t, user, r.request_id, input);
    return { id: r.request_id };
  });
}

/** UC-10 A1. Category and target stay fixed once the draft exists. */
export async function updateDraft(user: SessionUser, id: string, input: RequestDraftInput) {
  await tx(async (t) => {
    await lockRequest(t, id);
    const r = await ownRequest(t, user, id);
    if (r.status !== "Draft") throw new DomainError("INVALID_STATE", "A submitted request can no longer be edited.");
    if (r.target_listing_id) await assertTarget(t, user, r.target_listing_id, r.category.name);
    if (input.category !== undefined && input.category !== r.category.name) throw new DomainError("VALIDATION", "Start a new request to change the service.", { category: "Start a new request to change the service." });
    if (input.targetListingId !== undefined && input.targetListingId !== r.target_listing_id) throw new DomainError("VALIDATION", "Start a new request to change the recipient.", { targetListingId: "Start a new request to change the recipient." });
    await applyDraft(t, user, id, input, r);
  });
  return getRequest(user, id);
}

export async function discardDraft(user: SessionUser, id: string) {
  return tx(async (t) => {
    await lockRequest(t, id);
    const r = await ownRequest(t, user, id);
    if (r.status !== "Draft") throw new DomainError("INVALID_STATE", "Only an unsent request can be discarded. Cancel it instead.");
    await t.serviceRequest.delete({ where: { request_id: id } });
    return { discarded: true };
  });
}

// ── UC-11 Submit (SEQ-01) ──

export async function submitRequest(user: SessionUser, id: string, expectedReview?: string) {
  await tx(async (t) => {
    await lockRequest(t, id);
    const r = await ownRequest(t, user, id);
    const status = transition("request", r.status, "submit");
    if (expectedReview !== undefined && requestReview(requestDto(r)) !== expectedReview) {
      throw new DomainError("CONFLICT", "This draft changed. Review the latest saved details before submitting.");
    }
    const petIds = r.pets.map((p) => p.pet_id);
    const problem = requestProblems({ location: r.service_location, startsAt: r.starts_at, endsAt: r.ends_at, petIds, pickupRequired: r.pickup_required });
    if (problem) throw new DomainError("VALIDATION", Object.values(problem.fields)[0], problem.fields);
    await assertOwnPets(t, user, petIds);
    if (r.target_listing) {
      const listing = await assertTarget(t, user, r.target_listing.listing_id, r.category.name);
      const reason = listingProblem(listing, r);
      if (reason) throw new DomainError("RULE", reason);
      // Directed to the selected Backer: both can talk about it straight away.
      await t.conversation.create({ data: { request_id: id, backer_id: r.target_listing.backer_id } });
    }
    await t.serviceRequest.update({ where: { request_id: id }, data: { status, submitted_at: new Date() } });
  });
  const request = await getRequest(user, id);
  return { id, target: request.target?.backerName ?? null, matchedBackers: request.target ? 1 : await matchingBackerCount(id) };
}

// ── UC-16 Cancel (SEQ-05) ──

export async function cancelRequest(user: SessionUser, id: string) {
  return tx(async (t) => {
    await lockRequest(t, id);
    const r = await ownRequest(t, user, id);
    if (r.status === "Hired") throw new DomainError("INVALID_STATE", "This request already has a paid booking. Cancel the booking instead.");
    if (r.status === "Draft") throw new DomainError("INVALID_STATE", "This request was never submitted. Discard the draft instead.");
    const status = transition("request", r.status, "cancel");
    if (r.booking) {
      const payments = await t.payment.findMany({ where: { booking_id: r.booking.booking_id }, select: { status: true } });
      if (payments.some((p) => p.status === "Succeeded")) throw new DomainError("INVALID_STATE", "This request already has a paid booking. Cancel the booking instead.");
      if (payments.some((p) => p.status === "Pending")) throw new DomainError("RULE", "A payment for this request is still unresolved. Check the payment result before cancelling.");
      await t.booking.update({
        where: { booking_id: r.booking.booking_id },
        data: {
          status: transition("booking", r.booking.status, "requestCancelled"),
          cancelled_at: new Date(),
          cancellation_reason: "[Request cancelled before payment]",
        },
      });
    }
    await t.serviceRequest.update({ where: { request_id: id }, data: { status } });
    return { status };
  });
}
