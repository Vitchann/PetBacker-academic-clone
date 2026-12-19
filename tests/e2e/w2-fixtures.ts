import { Prisma, type PrismaClient } from "@prisma/client";
import { expect, test as base, type Browser, type BrowserContext, type TestInfo } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { client, ok, PASSWORD, type Client } from "./helpers";

export type W2Actor = { userId: string; email: string; page: Awaited<ReturnType<BrowserContext["newPage"]>>; api: Client };
export type W2Actors = { owner: W2Actor; backer: W2Actor; outsider: W2Actor; otherBacker: W2Actor };
export type BookingOptions = { status?: string; startsAt?: Date; endsAt?: Date };
export type W2Booking = { id: string; requestId: string; listingId: string; backerId: string; ownerId: string; conversationId: string };

/** Every test owns its identities and complete graph. Never write to seed accounts, pets or listings. */
export class W2Scope {
  readonly key = crypto.randomUUID();
  readonly emails: string[] = [];
  readonly requests: string[] = [];
  readonly listings: string[] = [];
  readonly pets: string[] = [];
  private readonly contexts: BrowserContext[] = [];
  private disposed = false;
  actors!: W2Actors;

  constructor(private readonly db: PrismaClient, private readonly browser: Browser, private readonly info: TestInfo) {}

  async initialize() {
    const actor = async (role: keyof W2Actors, displayName: string, backer = false): Promise<W2Actor> => {
      const email = `w2-${this.key}-${role.toLowerCase()}@petcare.test`;
      this.emails.push(email); // Track before registration, including partial setup failures.
      const context = await this.browser.newContext();
      this.contexts.push(context);
      const api = client(context.request);
      await ok(api("POST", "/auth/register", { email, displayName, password: PASSWORD, confirmPassword: PASSWORD }));
      const user = await this.db.user.findUniqueOrThrow({ where: { email } });
      if (backer) await this.db.backerProfile.create({ data: { user_id: user.user_id, bio: "Private W2 test identity" } });
      return { email, userId: user.user_id, api, page: await context.newPage() };
    };
    this.actors = {
      owner: await actor("owner", "Mai Tran"),
      backer: await actor("backer", "Linh Pham", true),
      outsider: await actor("outsider", "Sam Outsider"),
      otherBacker: await actor("otherBacker", "Bao Do", true),
    };
  }

  booking = async (options: BookingOptions = {}): Promise<W2Booking> => {
    const category = await this.db.serviceCategory.findUniqueOrThrow({ where: { name: "Pet Boarding" } });
    const listingId = crypto.randomUUID(), requestId = crypto.randomUUID(), petId = crypto.randomUUID();
    this.listings.push(listingId); this.requests.push(requestId); this.pets.push(petId);
    const now = Date.now(), status = options.status ?? "Confirmed";
    const startsAt = options.startsAt ?? new Date(now - 7200000);
    const endsAt = options.endsAt ?? new Date(startsAt.getTime() + 3600000);
    const location = `W2 isolation ${this.key}`; // Cannot match general HCMC jobs, even during setup.
    const { owner, backer } = this.actors;
    return this.db.$transaction(async (t) => {
      await t.serviceListing.create({ data: {
        listing_id: listingId, backer_id: backer.userId, category_id: category.category_id,
        title: `W2 fixture ${listingId}`, description: "Private, test-owned listing", public_location: location,
        capacity: 1, display_status: "Paused", // Paused is excluded from directory AND active job matching.
        pet_policies: { create: { species: "Cat", weight_band: "1-5kg" } },
        rates: { create: { rate_label: "W2 service", amount: "150000", currency: "VND", unit: "night" } },
      } });
      await t.pet.create({ data: { pet_id: petId, owner_id: owner.userId, name: "Biscuit", species: "Cat", weight_band: "1-5kg" } });
      await t.serviceRequest.create({ data: {
        request_id: requestId, owner_id: owner.userId, category_id: category.category_id,
        status: status === "PendingPayment" ? "Submitted" : "Hired", starts_at: startsAt, ends_at: endsAt,
        service_location: location, pickup_required: false, submitted_at: new Date(now - 86400000), notes: `W2 fixture ${this.key}`,
        pets: { create: { pet_id: petId } },
      } });
      const quote = await t.quotation.create({ data: {
        request_id: requestId, listing_id: listingId, currency: "VND", status: status === "PendingPayment" ? "Sent" : "Accepted", sent_at: new Date(now - 86400000),
        items: { create: { item_type: "Service rate", unit: "night", quantity: "1", unit_amount: "150000" } },
      }, include: { items: true } });
      const version = "version" in quote && typeof quote.version === "number" ? quote.version : undefined;
      const total = quote.items.reduce((sum, item) => sum.plus(item.quantity.mul(item.unit_amount)), new Prisma.Decimal(0));
      const booking = await t.booking.create({ data: {
        request_id: requestId, quotation_id: quote.quotation_id, ...(version === undefined ? {} : { quotation_version: version }),
        starts_at: startsAt, ends_at: endsAt, status, agreed_amount: total, currency: quote.currency,
        confirmed_at: status === "PendingPayment" ? null : new Date(now - 86400000),
        completed_at: ["Completed", "Closed"].includes(status) ? new Date(now - 1000) : null,
        cancelled_at: status === "Cancelled" ? new Date(now - 1000) : null,
      } });
      if (status !== "PendingPayment") await t.payment.create({ data: {
        booking_id: booking.booking_id, ...(version === undefined ? {} : { quotation_id: quote.quotation_id, quotation_version: version }),
        attempt_key: crypto.randomUUID(), amount: total, currency: quote.currency, status: "Succeeded", resolved_at: new Date(now - 86400000),
      } });
      if (status === "Closed") await t.review.create({ data: { booking_id: booking.booking_id, rating: 4, comment: `W2 existing ${booking.booking_id}` } });
      const conversation = await t.conversation.create({ data: { request_id: requestId, backer_id: backer.userId } });
      return { id: booking.booking_id, requestId, listingId, backerId: backer.userId, ownerId: owner.userId, conversationId: conversation.conversation_id };
    });
  };

  async dispose() {
    if (this.disposed) return;
    // Close browser contexts first, so pending polling/upload requests cannot recreate data during teardown.
    try { await Promise.all(this.contexts.map((context) => context.close())); }
    finally {
      const users = await this.db.user.findMany({ where: { email: { in: this.emails } }, select: { user_id: true, auth_ref: true } });
      const userIds = users.map((user) => user.user_id);
      const requests = await this.db.serviceRequest.findMany({ where: { OR: [{ request_id: { in: this.requests } }, { owner_id: { in: userIds } }] }, select: { request_id: true } });
      const requestIds = requests.map((request) => request.request_id);
      const before = await this.db.booking.findMany({ where: { request_id: { in: requestIds } }, select: { booking_id: true, starts_at: true, ends_at: true, status: true, quotation: { select: { listing_id: true } } } });
      const bookingIds = before.map((booking) => booking.booking_id);
      const listings = await this.db.serviceListing.findMany({ where: { listing_id: { in: this.listings } }, select: { listing_id: true, display_status: true } });
      const isolated = listings.every((listing) => listing.display_status === "Paused") && before.every((booking) => this.listings.includes(booking.quotation.listing_id));
      await this.db.$transaction(async (t) => {
        await t.message.deleteMany({ where: { OR: [{ conversation: { request_id: { in: requestIds } } }, { sender_id: { in: userIds } }] } });
        await t.supportEnquiry.deleteMany({ where: { OR: [{ user_id: { in: userIds } }, { booking_id: { in: bookingIds } }] } });
        await t.careUpdate.deleteMany({ where: { booking_id: { in: bookingIds } } });
        await t.review.deleteMany({ where: { booking_id: { in: bookingIds } } });
        await t.payment.deleteMany({ where: { booking_id: { in: bookingIds } } });
        await t.booking.deleteMany({ where: { booking_id: { in: bookingIds } } });
        await t.quotation.deleteMany({ where: { request_id: { in: requestIds } } });
        await t.conversation.deleteMany({ where: { OR: [{ request_id: { in: requestIds } }, { backer_id: { in: userIds } }] } });
        await t.jobDecline.deleteMany({ where: { OR: [{ request_id: { in: requestIds } }, { backer_id: { in: userIds } }] } });
        await t.serviceRequest.deleteMany({ where: { request_id: { in: requestIds } } });
        await t.favorite.deleteMany({ where: { OR: [{ user_id: { in: userIds } }, { listing_id: { in: this.listings } }] } });
        await t.serviceListing.deleteMany({ where: { listing_id: { in: this.listings } } });
        await t.pet.deleteMany({ where: { owner_id: { in: userIds } } });
        await t.mediaObject.deleteMany({ where: { owner_id: { in: userIds } } });
        await t.backerProfile.deleteMany({ where: { user_id: { in: userIds } } });
        await t.user.deleteMany({ where: { user_id: { in: userIds } } }); // AuthCredential cascades with its user.
      }, { timeout: 15000 });
      const remaining = {
        users: await this.db.user.count({ where: { user_id: { in: userIds } } }),
        requests: await this.db.serviceRequest.count({ where: { request_id: { in: requestIds } } }),
        listings: await this.db.serviceListing.count({ where: { listing_id: { in: this.listings } } }),
        pets: await this.db.pet.count({ where: { pet_id: { in: this.pets } } }),
        bookings: await this.db.booking.count({ where: { request_id: { in: requestIds } } }),
        payments: await this.db.payment.count({ where: { booking_id: { in: bookingIds } } }),
        reviews: await this.db.review.count({ where: { booking_id: { in: bookingIds } } }),
        careUpdates: await this.db.careUpdate.count({ where: { booking_id: { in: bookingIds } } }),
        quotations: await this.db.quotation.count({ where: { request_id: { in: requestIds } } }),
        conversations: await this.db.conversation.count({ where: { request_id: { in: requestIds } } }),
        messages: await this.db.message.count({ where: { sender_id: { in: userIds } } }),
        enquiries: await this.db.supportEnquiry.count({ where: { user_id: { in: userIds } } }),
        media: await this.db.mediaObject.count({ where: { owner_id: { in: userIds } } }),
        credentials: await this.db.authCredential.count({ where: { auth_ref: { in: users.map((user) => user.auth_ref) } } }),
      };
      const directory = resolve(process.env.W2_VERIFICATION_DIR ?? "../.local/verification/stage3-w2-isolation/manual", "fixture-audit");
      await mkdir(directory, { recursive: true });
      await writeFile(resolve(directory, `${this.key}.json`), JSON.stringify({ test: this.info.title, key: this.key, userIds, requestIds, listings, bookings: before, isolatedBeforeCleanup: isolated, remaining }, null, 2));
      expect(isolated, "W2 data must be isolated before cleanup, not merely removed after other tests").toBe(true);
      expect(Object.values(remaining).every((count) => count === 0), "W2-owned graph must be removed even after failures").toBe(true);
      this.disposed = true;
    }
  }
}

export function w2Test(db: PrismaClient) {
  return base.extend<{ w2: W2Scope; actors: W2Actors; fixture: W2Scope["booking"] }>({
    w2: async ({ browser }, provide, info) => {
      const scope = new W2Scope(db, browser, info);
      try { await scope.initialize(); await provide(scope); }
      finally { await scope.dispose(); }
    },
    actors: async ({ w2 }, provide) => provide(w2.actors),
    fixture: async ({ w2 }, provide) => provide(w2.booking),
  });
}
