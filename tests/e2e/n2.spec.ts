// Website N2 tests, independent of the Stage 2 survey and production/demo data.
import { PrismaClient } from "@prisma/client";
import { expect, test as base, type Page, type TestInfo } from "@playwright/test";
import { resolve } from "node:path";
import { BACKER, OWNER, ok, session } from "./helpers";

const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("N2 fixtures require a local test database ending in _test.");
}
const db = new PrismaClient({ datasourceUrl: url.href });
const evidence = resolve(process.env.N2_VERIFICATION_DIR ?? "../.local/verification/stage3-n2");
type Actor = Awaited<ReturnType<typeof session>>;
type Options = { status?: string; startsAt?: Date; endsAt?: Date };

async function fixture(options: Options = {}) {
  const source = await db.booking.findFirstOrThrow({
    where: { request: { owner: { email: OWNER } }, quotation: { listing: { backer: { user: { email: BACKER } } } } },
    include: { request: { include: { pets: true } }, quotation: { include: { items: true, listing: true } } },
  });
  const now = Date.now();
  const startsAt = options.startsAt ?? new Date(now - 7200000);
  const endsAt = options.endsAt ?? new Date(now - 3600000);
  const status = options.status ?? "Confirmed";
  // Main has the legacy model; Phong adds versioned quotes. Use the actual booked revision when present.
  const revision = "quotation_version" in source && typeof source.quotation_version === "number" ? source.quotation_version : undefined;
  const items = source.quotation.items.filter((item) => revision === undefined || ("version" in item && item.version === revision));
  if (!items.length) throw new Error("The source booking has no quotation items for its booked revision.");
  return db.$transaction(async (tx) => {
    const request = await tx.serviceRequest.create({ data: {
      owner_id: source.request.owner_id, category_id: source.request.category_id, status: "Hired",
      starts_at: startsAt, ends_at: endsAt, service_location: source.request.service_location,
      pickup_required: false, submitted_at: new Date(now - 86400000), notes: "N2 test fixture",
      pets: { create: source.request.pets.map((p) => ({ pet_id: p.pet_id })) },
    } });
    const quote = await tx.quotation.create({ data: {
      request_id: request.request_id, listing_id: source.quotation.listing_id, currency: source.currency,
      status: "Accepted", sent_at: new Date(now - 86400000),
      ...(revision === undefined ? {} : { version: revision }),
      items: { create: items.map((item) => ({ item_type: item.item_type, unit: item.unit, quantity: item.quantity, unit_amount: item.unit_amount, ...(revision === undefined ? {} : { version: revision }) })) },
    } });
    const quoteVersion = "version" in quote && typeof quote.version === "number" ? quote.version : undefined;
    const booking = await tx.booking.create({ data: {
      request_id: request.request_id, quotation_id: quote.quotation_id, starts_at: startsAt, ends_at: endsAt,
      ...(quoteVersion === undefined ? {} : { quotation_version: quoteVersion }),
      status, agreed_amount: source.agreed_amount, currency: source.currency,
      confirmed_at: status === "PendingPayment" ? null : new Date(now - 86400000),
      completed_at: ["Completed", "Closed"].includes(status) ? new Date(now - 1000) : null,
      cancelled_at: status === "Cancelled" ? new Date(now - 1000) : null,
    } });
    await tx.conversation.create({ data: { request_id: request.request_id, backer_id: source.quotation.listing.backer_id } });
    if (status !== "PendingPayment") await tx.payment.create({ data: {
      ...(quoteVersion === undefined ? {} : { quotation_id: quote.quotation_id, quotation_version: quoteVersion }),
      booking_id: booking.booking_id, attempt_key: crypto.randomUUID(), amount: source.agreed_amount,
      currency: source.currency, status: "Succeeded", resolved_at: new Date(now - 86400000),
    } });
    if (status === "Closed") await tx.review.create({ data: { booking_id: booking.booking_id, rating: 4, comment: `N2 existing ${booking.booking_id}` } });
    return { id: booking.booking_id, requestId: request.request_id, listingId: quote.listing_id, backerId: source.quotation.listing.backer_id, ownerId: request.owner_id };
  });
}
const test = base.extend<{ actors: { owner: Actor; backer: Actor; outsider: Actor; otherBacker: Actor } }>({
  actors: async ({ browser }, provide) => {
    const people = await Promise.all([OWNER, BACKER, "sam@petcare.test", "bao@petcare.test"].map((email) => session(browser, { email })));
    try { const [owner, backer, outsider, otherBacker] = people; await provide({ owner, backer, outsider, otherBacker }); }
    finally { await Promise.all(people.map((p) => p.page.context().close())); }
  },
});
test.afterAll(() => db.$disconnect());
const marker = (label: string) => `N2 ${label} ${crypto.randomUUID()}`;
const booking = (id: string) => db.booking.findUniqueOrThrow({ where: { booking_id: id }, include: { review: true } });
const complete = (actor: Actor, id: string) => actor.api("POST", `/bookings/${id}/complete`);
const close = (actor: Actor, id: string, body: unknown = { rating: 5 }) => actor.api("POST", `/bookings/${id}/close`, body);
async function screenshot(page: Page, info: TestInfo, name: string) {
  const path = resolve(evidence, name);
  await page.screenshot({ path, fullPage: true });
  await info.attach(name, { path, contentType: "image/png" });
}
async function openReview(page: Page, id: string) {
  await page.goto(`/bookings/${id}`);
  await page.getByRole("button", { name: "Review sitter and close booking", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Complete and close this booking?", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Confirm closure", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Review Linh Pham", exact: true })).toBeVisible();
}

test("UC-33: complete job then illustrate reviewing the Owner without any saved review", async ({ actors }, info) => {
  const { backer } = actors;
  const f = await fixture();
  await backer.page.goto(`/bookings/${f.id}`);
  await backer.page.getByRole("button", { name: "Complete job", exact: true }).click();
  await backer.page.getByRole("button", { name: "The service is finished", exact: true }).click();
  const demo = backer.page.getByRole("dialog", { name: "Review Pet Owner (demo)", exact: true });
  await expect(demo).toBeVisible();
  await expect(demo).toContainText("not saved or published");
  expect((await booking(f.id)).status).toBe("Completed");
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(0);
  const writes: string[] = [];
  backer.page.on("request", (r) => { if (["POST", "PUT", "PATCH", "DELETE"].includes(r.method())) writes.push(r.url()); });
  await demo.getByRole("radio", { name: "5 stars", exact: true }).check({ force: true });
  const text = marker("unsaved Owner review");
  await demo.getByLabel("Illustration comment").fill(text);
  await screenshot(backer.page, info, "uc33-owner-review-illustration.png");
  await demo.getByRole("button", { name: "Close illustration", exact: true }).click();
  await backer.page.reload();
  await expect(backer.page.getByRole("button", { name: "Complete job", exact: true })).toHaveCount(0);
  await backer.page.getByRole("button", { name: "Review Pet Owner (demo)", exact: true }).click();
  await expect(backer.page.getByLabel("Illustration comment")).toHaveValue("");
  expect(writes).toEqual([]);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(0);
});

test("UC-33: simultaneous UI clicks issue only one pending Complete request", async ({ actors }) => {
  const { backer } = actors;
  const f = await fixture();
  await backer.page.goto(`/bookings/${f.id}`);
  await backer.page.getByRole("button", { name: "Complete job", exact: true }).click();
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let posts = 0;
  await backer.page.route(`**/api/bookings/${f.id}/complete`, async (route) => { posts++; await gate; await route.continue(); });
  try {
    await backer.page.getByRole("button", { name: "The service is finished", exact: true }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await expect(backer.page.getByRole("button", { name: "The service is finished", exact: true })).toBeDisabled();
    await backer.page.waitForTimeout(300);
    expect(posts).toBe(1);
    release();
    await expect(backer.page.getByRole("dialog", { name: "Review Pet Owner (demo)", exact: true })).toBeVisible();
    expect((await booking(f.id)).status).toBe("Completed");
  } finally { release(); }
});

test("UC-15: S17 confirmation then review closes a Confirmed booking and appears publicly on the right Backer", async ({ actors, page }, info) => {
  const { owner } = actors;
  const f = await fixture();
  await owner.page.goto(`/bookings/${f.id}`);
  await owner.page.getByRole("button", { name: "Review sitter and close booking", exact: true }).click();
  expect((await booking(f.id)).status).toBe("Confirmed");
  await owner.page.getByRole("button", { name: "Confirm closure", exact: true }).click();
  expect((await booking(f.id)).status).toBe("Confirmed"); // The combined write is deferred until a valid review.
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByText("Choose a rating.", { exact: true })).toBeVisible();
  expect((await booking(f.id)).review).toBeNull();
  await owner.page.getByRole("radio", { name: "5 stars", exact: true }).check({ force: true });
  const text = marker("public Owner review");
  await owner.page.getByLabel("Your review").fill(text);
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  await expect(owner.page.getByText("Reviewed", { exact: true })).toBeVisible();
  await owner.page.reload();
  await expect(owner.page.getByText(text, { exact: true })).toHaveCount(1);
  await expect(owner.page.getByRole("button", { name: "Review sitter and close booking", exact: true })).toHaveCount(0);
  expect((await booking(f.id)).status).toBe("Closed");
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  await screenshot(owner.page, info, "uc15-owner-closed-booking.png");
  for (const path of [`/services/${f.listingId}`, `/backers/${f.backerId}`]) {
    await page.goto(path);
    await page.reload();
    const card = page.getByRole("listitem").filter({ hasText: text });
    await expect(page.getByText(text, { exact: true })).toHaveCount(1);
    await expect(card).toHaveCount(1);
    await expect(card.getByText("Mai Tran", { exact: true })).toBeVisible();
  }
  await screenshot(page, info, "uc15-public-backer-review.png");
});

test("UC-15: repeated form submits during one pending request save one review", async ({ actors }) => {
  const { owner } = actors;
  const f = await fixture();
  await openReview(owner.page, f.id);
  await owner.page.getByRole("radio", { name: "4 stars", exact: true }).check({ force: true });
  const field = owner.page.getByLabel("Your review");
  await field.fill(marker("one pending closure"));
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let posts = 0;
  await owner.page.route(`**/api/bookings/${f.id}/close`, async (route) => { posts++; await gate; await route.continue(); });
  try {
    await field.evaluate((element) => { const form = element.closest("form")!; form.requestSubmit(); form.requestSubmit(); });
    await expect(owner.page.getByRole("button", { name: "Submit review and close booking", exact: true })).toBeDisabled();
    await owner.page.waitForTimeout(300);
    expect(posts).toBe(1);
    release();
    await expect(owner.page.getByRole("dialog")).toHaveCount(0);
    expect((await booking(f.id)).status).toBe("Closed");
    expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  } finally { release(); }
});

test("N2: backend rejects wrong roles, outsiders and anonymous callers for both actions", async ({ actors, request }) => {
  const { owner, backer, outsider, otherBacker } = actors;
  const f = await fixture();
  expect((await complete(owner, f.id)).status).toBe(403);
  expect((await close(backer, f.id)).status).toBe(403);
  for (const person of [outsider, otherBacker]) {
    expect((await complete(person, f.id)).status).toBe(404);
    expect((await close(person, f.id)).status).toBe(404);
    await person.page.goto(`/bookings/${f.id}`);
    await expect(person.page.getByRole("heading", { name: "We could not find that page", exact: true })).toBeVisible();
  }
  for (const action of ["complete", "close"]) expect((await request.post(`/api/bookings/${f.id}/${action}`, { data: { rating: 5 } })).status()).toBe(401);
  expect((await booking(f.id)).status).toBe("Confirmed");
  expect((await booking(f.id)).review).toBeNull();
});

test("N2: policy P rejects invalid states and early actions without adding an ends_at wait to Complete", async ({ actors }) => {
  const { owner, backer } = actors;
  for (const status of ["PendingPayment", "Cancelled", "Closed"]) {
    const f = await fixture({ status });
    expect((await complete(backer, f.id)).status).toBe(status === "PendingPayment" ? 404 : 409);
    expect((await close(owner, f.id)).status).toBe(409);
    expect((await booking(f.id)).status).toBe(status);
  }
  const future = await fixture({ startsAt: new Date(Date.now() + 3600000), endsAt: new Date(Date.now() + 7200000) });
  expect((await complete(backer, future.id)).status).toBe(409);
  expect((await close(owner, future.id)).status).toBe(409);
  const running = await fixture({ endsAt: new Date(Date.now() + 3600000) });
  expect((await close(owner, running.id)).status).toBe(409);
  await backer.page.goto(`/bookings/${running.id}`);
  await backer.page.getByRole("button", { name: "Complete job", exact: true }).click();
  await expect(backer.page.getByRole("dialog")).toContainText("Only continue if the service has already finished");
  await ok(complete(backer, running.id));
  expect((await complete(backer, running.id)).status).toBe(409);
  await ok(close(owner, running.id)); // Completed permits Owner closure even before the booked end (P).
  expect((await booking(running.id)).status).toBe("Closed");
});

test("UC-15: validation failure leaves status/review untouched; valid input ignores forged reviewer and subject", async ({ actors, page }) => {
  const { owner, outsider } = actors;
  const f = await fixture({ status: "Completed" });
  for (const input of [{}, { rating: 0 }, { rating: 6 }, { rating: 1.5 }, { rating: "5" }, { rating: 4, comment: "x".repeat(2001) }, { rating: 4, comment: 7 }]) {
    expect((await close(owner, f.id, input)).status).toBe(400);
    expect((await booking(f.id)).status).toBe("Completed");
    expect((await booking(f.id)).review).toBeNull();
  }
  const impostor = await db.user.findUniqueOrThrow({ where: { email: outsider.email } });
  const text = marker("server-derived author and subject");
  await ok(close(owner, f.id, { rating: 1, comment: `  ${text}  `, authorId: impostor.user_id, reviewerId: impostor.user_id, backerId: impostor.user_id, bookingId: crypto.randomUUID() }));
  const saved = await db.review.findUniqueOrThrow({ where: { booking_id: f.id }, include: { booking: { include: { request: true, quotation: { include: { listing: true } } } } } });
  expect(saved.comment).toBe(text);
  expect(saved.booking.request.owner_id).toBe(f.ownerId);
  expect(saved.booking.quotation.listing.backer_id).toBe(f.backerId);
  await page.goto(`/backers/${f.backerId}`);
  await expect(page.getByText(text, { exact: true })).toBeVisible();
  const other = await db.user.findUniqueOrThrow({ where: { email: "bao@petcare.test" } });
  await page.goto(`/backers/${other.user_id}`);
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  const optional = await fixture({ status: "Completed" });
  await ok(close(owner, optional.id, { rating: 5, comment: "   " }));
  expect((await booking(optional.id)).review?.comment).toBeNull();
});

test("N2: concurrent and repeated API requests have one effect and cannot downgrade Closed", async ({ actors }) => {
  const { owner, backer } = actors;
  const f = await fixture();
  const results = await Promise.all([complete(backer, f.id), complete(backer, f.id)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  const completed = await booking(f.id);
  expect(completed.status).toBe("Completed");
  expect(completed.review).toBeNull();
  expect((await complete(backer, f.id)).status).toBe(409);
  expect((await booking(f.id)).completed_at).toEqual(completed.completed_at);
  const attempts = await Promise.all([close(owner, f.id, { rating: 5, comment: "N2 first" }), close(owner, f.id, { rating: 4, comment: "N2 second" })]);
  expect(attempts.map((r) => r.status).sort()).toEqual([200, 409]);
  const closed = await booking(f.id);
  expect(closed.status).toBe("Closed");
  expect(closed.completed_at).toEqual(completed.completed_at);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  expect((await complete(backer, f.id)).status).toBe(409);
  expect((await close(owner, f.id)).status).toBe(409);
  expect(await booking(f.id)).toEqual(closed);
  const ownerFirst = await fixture();
  await ok(close(owner, ownerFirst.id));
  const beforeLate = await booking(ownerFirst.id);
  expect((await complete(backer, ownerFirst.id)).status).toBe(409);
  expect(await booking(ownerFirst.id)).toEqual(beforeLate);
  const racing = await fixture();
  const race = await Promise.all([complete(backer, racing.id), close(owner, racing.id)]);
  expect([200, 409]).toContain(race[0].status);
  expect(race[1].status).toBe(200);
  expect((await booking(racing.id)).status).toBe("Closed");
  expect(await db.review.count({ where: { booking_id: racing.id } })).toBe(1);
});

test("UC-15: actual Review unique-constraint failure rolls back booking state and the UI can retry", async ({ actors }, info) => {
  const { owner } = actors;
  const f = await fixture({ status: "Completed" });
  await openReview(owner.page, f.id);
  await owner.page.getByRole("radio", { name: "4 stars", exact: true }).check({ force: true });
  const text = marker("atomic retry");
  await owner.page.getByLabel("Your review").fill(text);
  // Fault fixture only: insert a competing review after the form opened. No schema/trigger changes.
  const collision = await db.review.create({ data: { booking_id: f.id, rating: 2, comment: "N2 injected unique collision" } });
  const before = await booking(f.id);
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByRole("dialog").getByRole("alert")).toContainText("already saved");
  await expect(owner.page.getByLabel("Your review")).toHaveValue(text);
  await expect(owner.page.getByText("Booking closed. Thank you for your review!", { exact: true })).toHaveCount(0);
  expect(await booking(f.id)).toEqual(before);
  await screenshot(owner.page, info, "uc15-database-failure-rollback.png");
  await db.review.delete({ where: { review_id: collision.review_id } });
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  expect((await booking(f.id)).status).toBe("Closed");
  expect((await booking(f.id)).review?.comment).toBe(text);
});

for (const action of ["complete", "close"] as const) {
  test(`N2: ${action} HTTP/network failure is not reported as success`, async ({ actors }, info) => {
    const person = action === "complete" ? actors.backer : actors.owner;
    const f = await fixture();
    if (action === "close") {
      await openReview(person.page, f.id);
      await person.page.getByRole("radio", { name: "3 stars", exact: true }).check({ force: true });
      await person.page.getByLabel("Your review").fill("N2 failed closure draft");
    } else {
      await person.page.goto(`/bookings/${f.id}`);
      await person.page.getByRole("button", { name: "Complete job", exact: true }).click();
    }
    const endpoint = `**/api/bookings/${f.id}/${action}`;
    const button = person.page.getByRole("button", { name: action === "complete" ? "The service is finished" : "Submit review and close booking", exact: true });
    for (const mode of ["http", "network"]) {
      await person.page.route(endpoint, (route) => mode === "network" ? route.abort("failed") : route.fulfill({ status: 503, json: { error: { message: "N2 simulated unavailable service" } } }));
      await button.click();
      await expect(person.page.getByRole("dialog").getByRole("alert")).toContainText(mode === "http" ? "N2 simulated unavailable service" : "could not reach the server");
      expect((await booking(f.id)).status).toBe("Confirmed");
      expect((await booking(f.id)).review).toBeNull();
      await screenshot(person.page, info, `n2-${action}-${mode}-failure.png`);
      await person.page.unroute(endpoint);
    }
  });
}

test("UC-33: a stale Complete dialog after Owner closure cannot show the review illustration as success", async ({ actors }, info) => {
  const { owner, backer } = actors;
  const f = await fixture();
  await backer.page.goto(`/bookings/${f.id}`);
  await backer.page.getByRole("button", { name: "Complete job", exact: true }).click();
  await ok(close(owner, f.id));
  const snapshot = await booking(f.id);
  await backer.page.getByRole("button", { name: "The service is finished", exact: true }).click();
  await expect(backer.page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await expect(backer.page.getByRole("dialog", { name: "Review Pet Owner (demo)", exact: true })).toHaveCount(0);
  expect(await booking(f.id)).toEqual(snapshot);
  await screenshot(backer.page, info, "uc33-late-complete-denied.png");
});

async function draftReview(owner: Actor, id: string, comment: string) {
  await openReview(owner.page, id);
  await owner.page.getByRole("radio", { name: "5 stars", exact: true }).check({ force: true });
  await owner.page.getByLabel("Your review").fill(comment);
}

test("F03: committed closure with lost response recovers the saved review without reposting", async ({ actors }, info) => {
  const { owner } = actors;
  const f = await fixture();
  const comment = marker("F03 committed lost response");
  await draftReview(owner, f.id, comment);
  let posts = 0;
  await owner.page.route(`**/api/bookings/${f.id}/close`, async (route) => {
    posts++;
    const committed = await route.fetch();
    expect(committed.status()).toBe(200);
    await route.abort("failed"); // The transaction committed; only its response is lost.
  });
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect.poll(async () => (await booking(f.id)).status).toBe("Closed");
  expect((await booking(f.id)).review?.comment).toBe(comment);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  await expect(owner.page.getByText("Booking is closed. Saved review confirmed from the server.", { exact: true })).toBeVisible();
  expect(posts).toBe(1);
  await owner.page.reload();
  await expect(owner.page.getByText(comment, { exact: true })).toHaveCount(1);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  await screenshot(owner.page, info, "f03-recovered-committed-review.png");
});

test("F03: an uncommitted failed closure keeps the draft and allows an explicit retry", async ({ actors }) => {
  const { owner } = actors;
  const f = await fixture();
  const comment = marker("F03 not committed");
  await draftReview(owner, f.id, comment);
  const endpoint = `**/api/bookings/${f.id}/close`;
  let posts = 0;
  await owner.page.route(endpoint, (route) => { posts++; return route.abort("failed"); });
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByRole("dialog").getByRole("alert")).toContainText("The booking is not closed. Your draft is kept.");
  await expect(owner.page.getByLabel("Your review")).toHaveValue(comment);
  expect((await booking(f.id)).status).toBe("Confirmed");
  expect((await booking(f.id)).review).toBeNull();
  expect(posts).toBe(1);
  await owner.page.unroute(endpoint);
  await owner.page.getByRole("button", { name: "Submit review and close booking", exact: true }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  expect((await booking(f.id)).review?.comment).toBe(comment);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
});

test("F03: unavailable reconciliation keeps the draft and only a GET check can unlock recovery", async ({ actors }, info) => {
  const { owner } = actors;
  const f = await fixture();
  const comment = marker("F03 unknown until check");
  await draftReview(owner, f.id, comment);
  const endpoint = `**/api/bookings/${f.id}`;
  let posts = 0;
  await owner.page.route(`${endpoint}/close`, async (route) => {
    posts++; const committed = await route.fetch(); expect(committed.status()).toBe(200); await route.abort("failed");
  });
  await owner.page.route(endpoint, (route) => route.fulfill({ status: 503, json: { error: { message: "F03 read unavailable" } } }));
  const submit = owner.page.getByRole("button", { name: "Submit review and close booking", exact: true });
  await submit.click();
  await expect(owner.page.getByRole("dialog").getByRole("alert")).toContainText("We could not confirm whether this booking was closed");
  await expect(owner.page.getByLabel("Your review")).toHaveValue(comment);
  await expect(submit).toBeDisabled();
  await owner.page.getByRole("dialog").locator("form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
  expect(posts).toBe(1);
  await screenshot(owner.page, info, "f03-unconfirmed-keeps-draft.png");
  await owner.page.unroute(endpoint);
  await owner.page.getByRole("button", { name: "Check saved result", exact: true }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  expect(posts).toBe(1);
  expect((await booking(f.id)).status).toBe("Closed");
  expect((await booking(f.id)).review?.comment).toBe(comment);
  expect(await db.review.count({ where: { booking_id: f.id } })).toBe(1);
  await owner.page.reload();
  await expect(owner.page.getByText(comment, { exact: true })).toHaveCount(1);
});
