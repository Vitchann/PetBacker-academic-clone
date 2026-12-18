import "server-only";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { CATEGORIES, LISTING_PHOTO, MIN_BACKER_PET_PHOTOS, MIN_PLACE_PHOTOS } from "@/shared/constants";
import { DomainError } from "@/shared/errors";
import { locationMatches } from "@/shared/matching";
import { canTransition, transition } from "@/shared/state";
import type { SessionUser } from "../auth";
import { db, lockListing, tx, type Tx } from "../db";
import { assertUsableRefs } from "../media";
import type { instantBookingSchema, ListingInput } from "../schemas";

const include = {
  category: true,
  backer: { include: { user: { select: { display_name: true } } } },
  media: { orderBy: { sort_order: "asc" as const } },
  rates: { orderBy: { amount: "asc" as const } },
  pet_policies: true,
  care_policy: true,
} satisfies Prisma.ServiceListingInclude;
type Row = Prisma.ServiceListingGetPayload<{ include: typeof include }>;

export type Rating = { average: number; count: number };

/** The main service rate comes first, so cards and price sorting never show an add-on such as pickup. */
function mainRateFirst(category: string, rates: Row["rates"]) {
  const unit = CATEGORIES.find((c) => c.name === category)?.unit;
  const rank = (r: Row["rates"][number]) => (r.rate_label === category ? 0 : r.unit === unit && !/additional|extra/i.test(r.rate_label) ? 1 : 2);
  return [...rates].sort((a, b) => rank(a) - rank(b) || Number(a.amount) - Number(b.amount));
}

function listingDto(l: Row, rating: Rating) {
  return {
    id: l.listing_id,
    backerId: l.backer_id,
    backerName: l.backer.user.display_name,
    verificationLabel: l.backer.verification_label,
    category: l.category.name,
    title: l.title,
    description: l.description,
    location: l.public_location,
    capacity: l.capacity,
    status: l.display_status,
    petPhotos: l.media.filter((m) => m.media_type === LISTING_PHOTO.BackerOrPet).map((m) => m.object_ref),
    placePhotos: l.media.filter((m) => m.media_type === LISTING_PHOTO.Place).map((m) => m.object_ref),
    photos: l.media.map((m) => m.object_ref),
    rates: mainRateFirst(l.category.name, l.rates).map((r) => ({ id: r.rate_id, label: r.rate_label, amount: r.amount.toFixed(2), currency: r.currency, unit: r.unit, description: r.description })),
    petPolicies: l.pet_policies.map((p) => ({ species: p.species, weightBand: p.weight_band })),
    care: {
      supervision: l.care_policy?.supervision ?? null,
      sleepingArrangement: l.care_policy?.sleeping_arrangement ?? null,
      toiletBreaks: l.care_policy?.toilet_breaks ?? null,
      walks: l.care_policy?.walks ?? null,
      housingType: l.care_policy?.housing_type ?? null,
      outdoorSpace: l.care_policy?.outdoor_space ?? null,
      emergencyTransport: l.care_policy?.emergency_transport ?? null,
    },
    rating,
  };
}
export type ListingDto = ReturnType<typeof listingDto>;

async function ratings(listingIds: string[]): Promise<Map<string, Rating>> {
  const rows = await db.review.findMany({
    where: { booking: { quotation: { listing_id: { in: listingIds } } } },
    select: { rating: true, booking: { select: { quotation: { select: { listing_id: true } } } } },
  });
  const map = new Map<string, Rating>();
  for (const r of rows) {
    const id = r.booking.quotation.listing_id;
    const m = map.get(id) ?? { average: 0, count: 0 };
    map.set(id, { average: (m.average * m.count + r.rating) / (m.count + 1), count: m.count + 1 });
  }
  return map;
}
async function withRatings(rows: Row[]) {
  const map = await ratings(rows.map((r) => r.listing_id));
  return rows.map((r) => listingDto(r, map.get(r.listing_id) ?? { average: 0, count: 0 }));
}

export type SearchParams = { category?: string; location?: string; species?: string; weight?: string; sort?: string; page?: number };
export const PAGE_SIZE = 9;

/** UC-02. Only Listed services are searchable (UC-24: paused and hidden listings leave the directory). */
export async function searchListings(q: SearchParams) {
  const rows = await db.serviceListing.findMany({
    where: {
      display_status: "Listed",
      category: q.category ? { name: q.category } : undefined,
      pet_policies: q.species || q.weight
        ? { some: { species: q.species || undefined, ...(q.weight ? { OR: [{ weight_band: q.weight }, { weight_band: null }] } : {}) } }
        : undefined,
    },
    include,
    orderBy: { title: "asc" },
  });
  // Location text varies ("TP. Hồ Chí Minh", "HCMC"), so it is compared after normalisation.
  const found = await withRatings(rows.filter((r) => locationMatches(q.location ?? "", r.public_location)));
  const price = (l: ListingDto) => Number(l.rates[0]?.amount ?? Infinity) * (l.rates[0]?.currency === "USD" ? 25_000 : 1);
  if (q.sort === "price-asc") found.sort((a, b) => price(a) - price(b));
  else if (q.sort === "price-desc") found.sort((a, b) => price(b) - price(a));
  else found.sort((a, b) => b.rating.average - a.rating.average || b.rating.count - a.rating.count);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const requestedPage = Number.isSafeInteger(q.page) && q.page! > 0 ? q.page! : 1;
  const page = Math.min(requestedPage, pages);
  return { total: found.length, page, pages, items: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) };
}

/** UC-03. A hidden or paused listing still opens from its link; a closed one is gone for everybody else. */
export async function getListing(id: string, viewer: SessionUser | null) {
  if (!z.uuid().safeParse(id).success) throw new DomainError("NOT_FOUND", "This listing was not found.");
  const row = await db.serviceListing.findUnique({ where: { listing_id: id }, include });
  if (!row || (row.display_status === "Closed" && row.backer_id !== viewer?.id)) throw new DomainError("NOT_FOUND", "This listing was not found.");
  const [dto] = await withRatings([row]);
  const favorite = viewer ? Boolean(await db.favorite.findUnique({ where: { user_id_listing_id: { user_id: viewer.id, listing_id: id } } })) : false;
  const reviews = await reviewsWhere({ listing_id: id });
  return { ...dto, isOwn: row.backer_id === viewer?.id, favorite, reviews };
}

async function reviewsWhere(listing: Prisma.ServiceListingWhereInput) {
  const rows = await db.review.findMany({
    where: { booking: { quotation: { listing } } },
    include: { booking: { select: { request: { select: { owner: { select: { display_name: true } }, category: true } } } } },
    orderBy: { created_at: "desc" },
    take: 50,
  });
  return rows.map((r) => ({ id: r.review_id, rating: r.rating, comment: r.comment, createdAt: r.created_at, author: r.booking.request.owner.display_name, service: r.booking.request.category.name }));
}
export type ReviewDto = Awaited<ReturnType<typeof reviewsWhere>>[number];

/** UC-04 */
export async function getBackerProfile(id: string) {
  if (!z.uuid().safeParse(id).success) throw new DomainError("NOT_FOUND", "This Backer was not found.");
  const backer = await db.backerProfile.findUnique({ where: { user_id: id }, include: { user: true, listings: { where: { display_status: "Listed" }, include } } });
  if (!backer) throw new DomainError("NOT_FOUND", "This Backer was not found.");
  const publicListings = { backer_id: id, display_status: { not: "Closed" } };
  const [reviews, rating] = await Promise.all([
    reviewsWhere(publicListings),
    db.review.aggregate({ where: { booking: { quotation: { listing: publicListings } } }, _count: true, _avg: { rating: true } }),
  ]);
  return {
    id,
    name: backer.user.display_name,
    joinedAt: backer.user.created_at,
    bio: backer.bio,
    verificationLabel: backer.verification_label,
    listings: await withRatings(backer.listings),
    reviews,
    rating: { count: rating._count, average: rating._avg.rating ?? 0 },
  };
}

// ── UC-09 Favorites ──

export async function listFavorites(user: SessionUser) {
  const rows = await db.favorite.findMany({ where: { user_id: user.id, listing: { display_status: { not: "Closed" } } }, include: { listing: { include } }, orderBy: { created_at: "desc" } });
  return withRatings(rows.map((r) => r.listing));
}
export async function setFavorite(user: SessionUser, listingId: string, on: boolean) {
  if (!on) {
    await db.favorite.deleteMany({ where: { user_id: user.id, listing_id: listingId } });
  } else {
    await getListing(listingId, user);
    const key = { user_id: user.id, listing_id: listingId };
    await db.favorite.upsert({ where: { user_id_listing_id: key }, create: key, update: {} });
  }
  return { favorite: on };
}

// ── UC-22 to UC-25 Backer listing management ──

export async function listOwnListings(user: SessionUser) {
  const rows = await db.serviceListing.findMany({ where: { backer_id: user.id }, include, orderBy: { title: "asc" } });
  return (await withRatings(rows)).sort((a, b) => Number(a.status === "Closed") - Number(b.status === "Closed"));
}

export async function getOwnListing(user: SessionUser, id: string) {
  const listing = await getListing(id, user);
  if (!listing.isOwn) throw new DomainError("NOT_FOUND", "This listing was not found.");
  const ib = await db.instantBookingSetting.findUnique({ where: { listing_id: id }, include: { availabilities: { orderBy: { starts_at: "asc" } } } });
  return {
    ...listing,
    instantBooking: {
      enabled: ib?.enabled ?? false,
      minimumNoticeHours: ib?.minimum_notice_minutes != null ? ib.minimum_notice_minutes / 60 : null,
      amount: ib?.amount?.toFixed(2) ?? null,
      availability: ib?.availabilities.map((a) => ({ startsAt: a.starts_at, endsAt: a.ends_at })) ?? [],
    },
  };
}

function assertPhotos(input: ListingInput) {
  const fields: Record<string, string> = {};
  if (input.petPhotos.length < MIN_BACKER_PET_PHOTOS) fields.petPhotos = `Add at least ${MIN_BACKER_PET_PHOTOS} photos of yourself or pets.`;
  if (input.placePhotos.length < MIN_PLACE_PHOTOS) fields.placePhotos = "Add at least 1 photo of the service place.";
  const first = Object.values(fields)[0];
  if (first) throw new DomainError("VALIDATION", first, fields);
}

async function columns(t: Tx, input: ListingInput) {
  const category = await t.serviceCategory.findUnique({ where: { name: input.category } });
  if (!category) throw new DomainError("VALIDATION", "Choose a service type.", { category: "Choose a service type." });
  return { category_id: category.category_id, title: input.title, description: input.description, public_location: input.location, capacity: input.capacity };
}

function children(input: ListingInput) {
  const policies = new Map(input.petPolicies.map((p) => [`${p.species}|${p.weightBand ?? ""}`, p]));
  return {
    pet_policies: { create: [...policies.values()].map((p) => ({ species: p.species, weight_band: p.weightBand })) },
    care_policy: {
      create: {
        supervision: input.care.supervision,
        sleeping_arrangement: input.care.sleepingArrangement,
        toilet_breaks: input.care.toiletBreaks,
        walks: input.care.walks,
        housing_type: input.care.housingType,
        outdoor_space: input.care.outdoorSpace,
        emergency_transport: input.care.emergencyTransport,
      },
    },
    rates: { create: input.rates.map((r) => ({ rate_label: r.label, amount: r.amount, currency: input.currency, unit: r.unit, description: r.description })) },
    media: {
      create: [
        ...input.petPhotos.map((object_ref) => ({ object_ref, media_type: LISTING_PHOTO.BackerOrPet })),
        ...input.placePhotos.map((object_ref) => ({ object_ref, media_type: LISTING_PHOTO.Place })),
      ].map((m, sort_order) => ({ ...m, sort_order })),
    },
  };
}

export async function createListing(user: SessionUser, input: ListingInput) {
  assertPhotos(input);
  return tx(async (t) => {
    await assertUsableRefs(t, user, [...input.petPhotos, ...input.placePhotos]);
    // Any account may act as a Backer: the profile appears with the first listing.
    await t.backerProfile.upsert({ where: { user_id: user.id }, create: { user_id: user.id }, update: {} });
    const listing = await t.serviceListing.create({ data: { backer_id: user.id, display_status: "Listed", ...(await columns(t, input)), ...children(input) } });
    return { id: listing.listing_id };
  });
}

export async function updateListing(user: SessionUser, id: string, input: ListingInput) {
  assertPhotos(input);
  const before = await getOwnListing(user, id);
  return tx(async (t) => {
    await lockListing(t, id);
    const current = await t.serviceListing.findUniqueOrThrow({ where: { listing_id: id }, include: { _count: { select: { quotations: true, targeted_requests: true } } } });
    if (current.display_status === "Closed") throw new DomainError("INVALID_STATE", "A closed listing cannot be edited.");
    if (input.category !== before.category && current._count.quotations + current._count.targeted_requests > 0) {
      throw new DomainError("RULE", "The service type cannot change because requests or quotations already use this listing.", { category: "Already used by requests or quotations." });
    }
    await assertUsableRefs(t, user, [...input.petPhotos, ...input.placePhotos], before.photos);
    const where = { listing_id: id };
    await t.listingPetPolicy.deleteMany({ where });
    await t.listingCarePolicy.deleteMany({ where });
    await t.listingRate.deleteMany({ where });
    await t.listingMedia.deleteMany({ where });
    await t.serviceListing.update({ where, data: { ...(await columns(t, input)), ...children(input) } });
    return { id };
  });
}

export async function changeListingStatus(user: SessionUser, id: string, action: string) {
  await getOwnListing(user, id);
  return tx(async (t) => {
    await lockListing(t, id);
    const l = await t.serviceListing.findUniqueOrThrow({ where: { listing_id: id } });
    const status = transition("listing", l.display_status, action);
    await t.serviceListing.update({ where: { listing_id: id }, data: { display_status: status } });
    return { status };
  });
}

/** UC-27. Configuration only: nothing in the booking workflow reads these values. */
export async function saveInstantBooking(user: SessionUser, id: string, input: z.infer<typeof instantBookingSchema>) {
  const listing = await getOwnListing(user, id);
  if (!canTransition("listing", listing.status, "close")) throw new DomainError("INVALID_STATE", "A closed listing cannot be edited.");
  const data = {
    enabled: input.enabled,
    minimum_notice_minutes: input.minimumNoticeHours === null ? null : input.minimumNoticeHours * 60,
    amount: input.amount,
    currency: input.amount === null ? null : (listing.rates[0]?.currency ?? "VND"),
  };
  await tx(async (t) => {
    await t.instantBookingSetting.upsert({ where: { listing_id: id }, create: { listing_id: id, ...data }, update: data });
    await t.instantAvailability.deleteMany({ where: { listing_id: id } });
    await t.instantAvailability.createMany({ data: input.availability.map((a) => ({ listing_id: id, starts_at: a.startsAt, ends_at: a.endsAt })) });
  });
  return { saved: true };
}

