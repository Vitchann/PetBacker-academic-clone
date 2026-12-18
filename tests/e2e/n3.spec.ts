// Website N3 tests, independent of the Stage 2 survey and production/demo data.
import { PrismaClient } from "@prisma/client";
import { expect, test as base, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { BACKER, OWNER, ok, session } from "./helpers";

const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("N3 fixtures require a local test database ending in _test.");
}
const db = new PrismaClient({ datasourceUrl: url.href });
const evidence = resolve(process.env.N3_VERIFICATION_DIR ?? "../.local/verification/stage3-n3");
type Actor = Awaited<ReturnType<typeof session>>;
type Options = { status?: string; startsAt?: Date; endsAt?: Date };

async function fixture(options: Options = {}) {
  const source = await db.booking.findFirstOrThrow({
    where: { request: { owner: { email: OWNER } }, quotation: { listing: { backer: { user: { email: BACKER } } } } },
    include: { request: { include: { pets: true } }, quotation: { include: { items: true, listing: true } } },
  });
  const now = Date.now();
  const startsAt = options.startsAt ?? new Date(now - 7200000);
  const endsAt = options.endsAt ?? new Date(startsAt.getTime() + 3600000);
  const status = options.status ?? "Confirmed";
  // Retain main's fixture while respecting Phong's actual snapshot revision and Payment_version_pair.
  const revision = "quotation_version" in source && typeof source.quotation_version === "number" ? source.quotation_version : undefined;
  const items = source.quotation.items.filter((item) => revision === undefined || ("version" in item && item.version === revision));
  if (!items.length) throw new Error("The source booking has no quotation items for its booked revision.");
  return db.$transaction(async (tx) => {
    const request = await tx.serviceRequest.create({ data: {
      owner_id: source.request.owner_id, category_id: source.request.category_id, status: "Hired",
      starts_at: startsAt, ends_at: endsAt, service_location: source.request.service_location,
      pickup_required: false, submitted_at: new Date(now - 86400000), notes: "N3 test fixture",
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
    if (status === "Closed") await tx.review.create({ data: { booking_id: booking.booking_id, rating: 4, comment: `N3 existing ${booking.booking_id}` } });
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
const marker = (label: string) => `N3 ${label} ${crypto.randomUUID()}`;
const booking = (id: string) => db.booking.findUniqueOrThrow({ where: { booking_id: id }, include: { review: true } });
const complete = (actor: Actor, id: string) => actor.api("POST", `/bookings/${id}/complete`);
async function screenshot(page: Page, info: TestInfo, name: string) {
  const path = resolve(evidence, name);
  await page.screenshot({ path, fullPage: true });
  await info.attach(name, { path, contentType: "image/png" });
}

const cancel = (actor: Actor, id: string, reason = "personal", details = marker("cancel reason")) => actor.api("POST", `/bookings/${id}/cancel`, { reason, details });
const enquiry = (actor: Actor, kind: "general" | "refund" | "dispute", bookingId?: string, extra = {}) => actor.api("POST", "/enquiries", {
  kind, ...(kind === "general" ? { type: "General enquiry" } : { bookingId }), title: marker(kind), message: "Please consider this issue.", ...extra,
});
async function history(id: string) {
  const b = await db.booking.findUniqueOrThrow({ where: { booking_id: id }, include: { payments: true, request: true, quotation: { include: { items: true } } } });
  return JSON.parse(JSON.stringify({ payments: b.payments, request: b.request, quotation: b.quotation }));
}
async function upload(actor: Actor) {
  const response = await actor.api.request.post("/api/media", { multipart: { file: { name: "support.jpg", mimeType: "image/jpeg", buffer: await readFile("public/demo/cat-nap.jpg") } } });
  expect(response.status()).toBe(200);
  return (await response.json()).data.ref as string;
}
async function openCancel(actor: Actor, id: string, reason = "Personal reasons") {
  await actor.page.goto(`/bookings/${id}`);
  await actor.page.getByRole("button", { name: "Cancel booking", exact: true }).click();
  const dialog = actor.page.getByRole("dialog", { name: "Cancel this booking?", exact: true });
  await dialog.getByRole("radio", { name: reason, exact: true }).check();
  return dialog;
}
async function fillGeneral(actor: Actor, title: string) {
  await actor.page.goto("/support/new");
  await actor.page.getByLabel("Enquiry type").selectOption("General enquiry");
  await actor.page.getByLabel("Title", { exact: true }).fill(title);
  await actor.page.getByLabel("Message", { exact: true }).fill("Please help with this enquiry.");
}

test("UC-17/BR-08: Owner cancellation before service preserves paid history and differs from request cancellation", async ({ actors }, info) => {
  const f = await fixture({ startsAt: new Date(Date.now() + 3600000), endsAt: new Date(Date.now() + 7200000) });
  const before = await history(f.id);
  expect((await actors.owner.api("POST", `/requests/${f.requestId}/cancel`)).status).toBe(409);
  const dialog = await openCancel(actors.owner, f.id);
  await expect(dialog).toContainText("The service has not started");
  await dialog.getByLabel("Details", { exact: true }).fill("My travel plan changed.");
  await screenshot(actors.owner.page, info, "uc17-owner-before-service.png");
  await dialog.getByRole("button", { name: "Cancel booking", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await actors.owner.page.reload();
  expect((await booking(f.id)).status).toBe("Cancelled");
  expect((await booking(f.id)).cancellation_reason).toContain("Pet Owner, before service");
  expect(await history(f.id)).toEqual(before);
  expect(await db.supportEnquiry.count({ where: { booking_id: f.id } })).toBe(0);
  // BR-07 is not a general pre-service guard, even if the API reason is dispute.
  const second = await fixture({ startsAt: new Date(Date.now() + 3600000) });
  expect((await cancel(actors.owner, second.id, "dispute")).status).toBe(200);
});

test("UC-17: Owner personal/other and hired Backer before/after-start branches require no dispute notice", async ({ actors }) => {
  for (const [actor, future, reason, branch] of [
    [actors.owner, false, "personal", "Pet Owner, after check-in"],
    [actors.owner, false, "other", "Pet Owner, after check-in"],
    [actors.backer, true, "personal", "Backer, before service"],
    [actors.backer, false, "other", "Backer, during service"],
  ] as const) {
    const f = await fixture(future ? { startsAt: new Date(Date.now() + 3600000) } : {});
    const before = await history(f.id);
    const result = await ok(cancel(actor, f.id, reason));
    expect(result.status).toBe("Cancelled");
    expect((await booking(f.id)).cancellation_reason).toContain(`[${branch}]`);
    expect(await history(f.id)).toEqual(before);
    expect(result.treatment).not.toMatch(/\d+%|refund (?:sent|completed|issued)/i);
  }
});

test("UC-17: hired Backer cancels through the booking UI without a refund or account-review success claim", async ({ actors }, info) => {
  const f = await fixture({ endsAt: new Date(Date.now() + 3600000) });
  const before = await history(f.id);
  const dialog = await openCancel(actors.backer, f.id, "I can no longer provide the service");
  await expect(dialog).toContainText("does not calculate or send refunds");
  await dialog.getByLabel("Details", { exact: true }).fill("Unable to continue caring for this booking.");
  await screenshot(actors.backer.page, info, "uc17-hired-backer-cancel.png");
  await dialog.getByRole("button", { name: "Cancel booking", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await actors.backer.page.reload();
  expect((await booking(f.id)).status).toBe("Cancelled");
  expect(await history(f.id)).toEqual(before);
  await expect(actors.backer.page.getByRole("button", { name: "Cancel booking", exact: true })).toHaveCount(0);
});

test("BR-07/UC-19/18: notice then cancellation then refund intake are three separate stored actions", async ({ actors }, info) => {
  const f = await fixture({ endsAt: new Date(Date.now() + 3600000) });
  const before = await history(f.id);
  expect((await cancel(actors.owner, f.id, "dispute")).status).toBe(422);
  const dialog = await openCancel(actors.owner, f.id, "A problem or dispute with the service");
  await expect(dialog).toContainText("Report the dispute first");
  await expect(dialog.getByRole("button", { name: "Cancel booking", exact: true })).toHaveCount(0);
  await dialog.getByRole("link", { name: "Report a dispute", exact: true }).click();
  await expect(actors.owner.page.getByLabel("Booking", { exact: true })).toHaveValue(f.id);
  await expect(actors.owner.page.getByText(/A Pet Owner may open a dispute within 2 days after job completion/)).toBeVisible();
  await expect(actors.owner.page.getByText("BR-10:", { exact: false })).toHaveCount(0);
  const noticeTitle = marker("notice only");
  await actors.owner.page.getByLabel("Title", { exact: true }).fill(noticeTitle);
  await actors.owner.page.getByLabel("Reason and description").fill("Missing agreed care. Please consider this issue.");
  await actors.owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(actors.owner.page).toHaveURL(/\/support$/);
  expect((await booking(f.id)).status).toBe("Confirmed");
  const ticket = await db.supportEnquiry.findFirstOrThrow({ where: { title: noticeTitle } });
  expect(ticket).toMatchObject({ user_id: f.ownerId, booking_id: f.id, enquiry_type: "Service dispute" });
  const afterNotice = await openCancel(actors.owner, f.id, "A problem or dispute with the service");
  await expect(afterNotice).toContainText("final refund amount is decided after the dispute is resolved");
  await afterNotice.getByLabel("Details", { exact: true }).fill("Please cancel after my notice.");
  await afterNotice.getByRole("button", { name: "Cancel booking", exact: true }).click();
  await expect(afterNotice).toHaveCount(0);
  expect((await booking(f.id)).status).toBe("Cancelled");
  await actors.owner.page.getByRole("link", { name: "Request a refund", exact: true }).click();
  const refundTitle = marker("refund intake");
  await actors.owner.page.getByLabel("Title", { exact: true }).fill(refundTitle);
  await actors.owner.page.getByLabel("Reason and description").fill("Please consider the unused service; no amount has been decided.");
  await actors.owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(actors.owner.page).toHaveURL(/\/support$/);
  await expect(actors.owner.page.getByText("Refund request received for consideration", { exact: true })).toBeVisible();
  await actors.owner.page.reload();
  await expect(actors.owner.page.getByText(refundTitle, { exact: true })).toHaveCount(1);
  await expect(actors.owner.page.getByText(noticeTitle, { exact: true })).toHaveCount(1);
  await expect(actors.owner.page.getByText(/does not investigate or resolve disputes/)).toBeVisible();
  expect(await db.supportEnquiry.count({ where: { booking_id: f.id } })).toBe(2);
  expect(await history(f.id)).toEqual(before);
  await screenshot(actors.owner.page, info, "uc18-19-separate-received-intakes.png");
});

test("BR-07: wrong booking, wrong author and general tickets cannot substitute for this Owner's dispute notice", async ({ actors }) => {
  const first = await fixture();
  const target = await fixture();
  await ok(enquiry(actors.owner, "dispute", first.id));
  await ok(enquiry(actors.owner, "general", undefined, { bookingId: target.id, type: "Request or booking" }));
  expect((await cancel(actors.owner, target.id, "dispute")).status).toBe(422);
  const outsider = await db.user.findUniqueOrThrow({ where: { email: actors.outsider.email } });
  // Fault fixture: such a row is not creatable through the authenticated intake API.
  const invalidNotice = await db.supportEnquiry.create({ data: { user_id: outsider.user_id, booking_id: target.id, enquiry_type: "Service dispute", title: marker("foreign author"), message: "Wrong author" } });
  expect((await ok(actors.owner.api("GET", `/bookings/${target.id}`))).disputeReported).toBe(false);
  expect((await cancel(actors.owner, target.id, "dispute")).status).toBe(422);
  expect((await booking(target.id)).status).toBe("Confirmed");
  await db.supportEnquiry.delete({ where: { enquiry_id: invalidNotice.enquiry_id } });
  await ok(enquiry(actors.owner, "dispute", target.id));
  expect((await cancel(actors.owner, target.id, "dispute")).status).toBe(200);
});

test("UC-17: outsiders and non-hired Backers cannot cancel by changed ID or API", async ({ actors }) => {
  const f = await fixture();
  for (const actor of [actors.outsider, actors.otherBacker]) {
    expect((await cancel(actor, f.id)).status).toBe(404);
    expect((await actor.api("GET", `/bookings/${f.id}`)).status).toBe(404);
    await actor.page.goto(`/bookings/${f.id}`);
    await expect(actor.page.getByRole("heading", { name: "We could not find that page", exact: true })).toBeVisible();
    await expect(actor.page.getByRole("button", { name: "Cancel booking", exact: true })).toHaveCount(0);
  }
  expect((await booking(f.id)).status).toBe("Confirmed");
});

test("UC-17: invalid status/unpaid/validation requests do not mutate bookings or payments", async ({ actors }) => {
  for (const status of ["PendingPayment", "Completed", "Closed", "Cancelled"]) {
    const f = await fixture({ status });
    const before = await booking(f.id);
    const retained = await history(f.id);
    expect((await cancel(actors.owner, f.id)).status).toBe(409);
    expect(await booking(f.id)).toEqual(before);
    expect(await history(f.id)).toEqual(retained);
  }
  const f = await fixture();
  for (const body of [{ reason: "personal", details: "  " }, { reason: "invented", details: "Reason" }, { reason: "personal", details: "x".repeat(1001) }]) {
    expect((await actors.owner.api("POST", `/bookings/${f.id}/cancel`, body)).status).toBe(400);
  }
  expect((await booking(f.id)).status).toBe("Confirmed");
  // Inconsistent state fault: a Confirmed label alone is not evidence of payment.
  await db.payment.deleteMany({ where: { booking_id: f.id } });
  expect((await cancel(actors.owner, f.id)).status).toBe(409);
  expect((await ok(actors.owner.api("GET", `/bookings/${f.id}`))).can.cancel.allowed).toBe(false);
});

test("UC-17: concurrent participant cancellations have one winner and preserve the first result", async ({ actors }) => {
  const f = await fixture();
  const before = await history(f.id);
  const results = await Promise.all([cancel(actors.owner, f.id), cancel(actors.backer, f.id)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  const settled = await booking(f.id);
  expect((await cancel(actors.owner, f.id)).status).toBe(409);
  expect(await booking(f.id)).toEqual(settled);
  expect(await history(f.id)).toEqual(before);
});

test("UC-17: a cancellation racing Complete cannot overwrite a terminal or completed state", async ({ actors }) => {
  const f = await fixture();
  const results = await Promise.all([cancel(actors.owner, f.id), complete(actors.backer, f.id)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  const settled = await booking(f.id);
  expect(["Cancelled", "Completed"]).toContain(settled.status);
  if (settled.status === "Completed") expect((await cancel(actors.owner, f.id)).status).toBe(409);
  else expect((await complete(actors.backer, f.id)).status).toBe(409);
  expect(await booking(f.id)).toEqual(settled);
});

test("UC-17: failed send preserves reason/details; two simultaneous submits send one request", async ({ actors }, info) => {
  const f = await fixture();
  const { owner } = actors;
  const dialog = await openCancel(owner, f.id);
  const details = marker("retained cancellation draft");
  await dialog.getByLabel("Details", { exact: true }).fill(details);
  const endpoint = `**/api/bookings/${f.id}/cancel`;
  await owner.page.route(endpoint, (route) => route.fulfill({ status: 503, json: { error: { message: "Cancellation temporarily unavailable" } } }));
  await dialog.getByRole("button", { name: "Cancel booking", exact: true }).click();
  await expect(dialog.getByText("Cancellation temporarily unavailable", { exact: true })).toBeVisible();
  await expect(dialog.getByLabel("Details", { exact: true })).toHaveValue(details);
  await expect(dialog.getByRole("radio", { name: "Personal reasons", exact: true })).toBeChecked();
  expect((await booking(f.id)).status).toBe("Confirmed");
  await screenshot(owner.page, info, "uc17-failure-retains-draft.png");
  await owner.page.unroute(endpoint);
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let posts = 0;
  await owner.page.route(endpoint, async (route) => { posts++; await gate; await route.continue(); });
  try {
    await dialog.locator("form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
    await expect(dialog.getByRole("button", { name: "Cancel booking", exact: true })).toBeDisabled();
    await owner.page.waitForTimeout(300);
    expect(posts).toBe(1);
    release();
    await expect(dialog).toHaveCount(0);
    expect((await booking(f.id)).status).toBe("Cancelled");
  } finally { release(); }
});

test("UC-18/19: only the booking Owner can create contextual intakes; client user/type fields are ignored", async ({ actors }) => {
  const f = await fixture();
  const before = await history(f.id);
  for (const kind of ["refund", "dispute"] as const) {
    for (const actor of [actors.backer, actors.otherBacker, actors.outsider]) expect((await enquiry(actor, kind, f.id)).status).toBe(404);
    const result = await ok(enquiry(actors.owner, kind, f.id, { user_id: crypto.randomUUID(), type: "General enquiry", enquiry_type: "Invented", status: "Resolved" }));
    expect(await db.supportEnquiry.findUniqueOrThrow({ where: { enquiry_id: result.id } })).toMatchObject({ user_id: f.ownerId, booking_id: f.id, enquiry_type: kind === "refund" ? "Refund request" : "Service dispute" });
  }
  expect((await booking(f.id)).status).toBe("Confirmed");
  expect(await history(f.id)).toEqual(before);
  expect((await enquiry(actors.owner, "general", undefined, { type: "Service dispute", bookingId: f.id })).status).toBe(400);
  const unpaid = await fixture({ status: "PendingPayment" });
  expect((await enquiry(actors.owner, "refund", unpaid.id)).status).toBe(422);
  expect(await db.supportEnquiry.count({ where: { booking_id: unpaid.id } })).toBe(0);
});

test("BR-10: display the opening rule without enforcing 48h or treating Closed/end/review as job completion", async ({ actors }, info) => {
  for (const status of ["Completed", "Closed"]) {
    const f = await fixture({ status });
    await db.booking.update({ where: { booking_id: f.id }, data: { completed_at: new Date(Date.now() - 10 * 86400000) } });
    const before = await booking(f.id);
    await ok(enquiry(actors.owner, "dispute", f.id));
    expect(await booking(f.id)).toEqual(before);
    await actors.owner.page.goto(`/support/new?kind=dispute&booking=${f.id}`);
    await expect(actors.owner.page.getByLabel("Booking", { exact: true })).toHaveValue(f.id);
    await expect(actors.owner.page.getByText(/without automatically calculating the two-day deadline/)).toBeVisible();
  }
  const future = await fixture({ startsAt: new Date(Date.now() + 3600000) });
  expect((await enquiry(actors.owner, "dispute", future.id)).status).toBe(422);
  const cancelled = await fixture({ status: "Cancelled" });
  expect((await enquiry(actors.owner, "dispute", cancelled.id)).status).toBe(422);
  await screenshot(actors.owner.page, info, "br10-rule-without-invented-deadline.png");
});

test("UC-21: backend validates type/title/message/booking/ref and never saves invalid submissions", async ({ actors }) => {
  const owner = actors.owner;
  const before = await db.supportEnquiry.count();
  for (const extra of [{ type: "" }, { type: "Refund request" }, { title: "  " }, { title: "x".repeat(121) }, { message: " " }, { message: "x".repeat(4001) }, { attachmentRef: "https://example.test/secret.jpg" }]) {
    expect((await enquiry(owner, "general", undefined, extra)).status).toBe(400);
  }
  expect((await enquiry(owner, "refund", "not-a-uuid")).status).toBe(400);
  expect(await db.supportEnquiry.count()).toBe(before);
  const response = await owner.api.request.post("/api/enquiries", { data: "{invalid", headers: { "content-type": "application/json" } });
  expect(response.status()).toBe(400);
});

test("UC-21: private screenshots and ticket lists remain restricted to their author after reload and ID tampering", async ({ actors, request }, info) => {
  const f = await fixture();
  const ref = await upload(actors.owner);
  const title = marker("private screenshot ticket");
  const ticket = await ok(enquiry(actors.owner, "dispute", f.id, { title, attachmentRef: ref }));
  const ownImage = await actors.owner.api.request.get(ref);
  expect(ownImage.status()).toBe(200);
  expect(ownImage.headers()["cache-control"]).toBe("private, no-store");
  expect((await ownImage.body()).length).toBeGreaterThan(0);
  await actors.owner.page.goto("/support");
  await actors.owner.page.reload();
  const card = actors.owner.page.getByRole("listitem").filter({ hasText: title });
  await expect(card.getByRole("img", { name: "Attachment", exact: true })).toBeVisible();
  expect(await card.getByRole("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await screenshot(actors.owner.page, info, "uc21-own-private-ticket-and-photo.png");
  for (const actor of [actors.backer, actors.otherBacker, actors.outsider]) {
    const rows = await ok(actor.api("GET", `/enquiries?userId=${f.ownerId}&bookingId=${f.id}&id=${ticket.id}`));
    expect(rows.some((row: { id: string }) => row.id === ticket.id)).toBe(false);
    expect((await actor.api.request.get(`/api/enquiries/${ticket.id}`)).status()).toBe(404); // No detail endpoint exists.
    expect((await actor.api.request.get(ref)).status()).toBe(404);
    expect((await enquiry(actor, "general", undefined, { attachmentRef: ref })).status).toBe(403);
    await actor.page.goto("/support");
    await expect(actor.page.getByText(title, { exact: true })).toHaveCount(0);
  }
  expect((await request.get(ref)).status()).toBe(404);
  expect((await request.get("/api/enquiries")).status()).toBe(401);
  expect((await request.post("/api/enquiries", { data: { kind: "general" } })).status()).toBe(401);
});

test("UC-21: Owner and Backer submit support with optional screenshots; concurrent UI submit issues one POST", async ({ actors }) => {
  for (const actor of [actors.owner, actors.backer]) {
    const title = marker(`support from ${actor.email}`);
    await fillGeneral(actor, title);
    let release!: () => void;
    const gate = new Promise<void>((done) => { release = done; });
    let posts = 0;
    await actor.page.route("**/api/enquiries", async (route) => { posts++; await gate; await route.continue(); });
    try {
      await actor.page.locator("form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
      await expect(actor.page.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
      await actor.page.waitForTimeout(300);
      expect(posts).toBe(1);
      release();
      await expect(actor.page).toHaveURL(/\/support$/);
      await actor.page.reload();
      await expect(actor.page.getByText(title, { exact: true })).toHaveCount(1);
      expect(await db.supportEnquiry.count({ where: { title } })).toBe(1);
    } finally { release(); }
  }
});

test("UC-21: wait for screenshot upload; validation/server/network failures retain draft and attachment", async ({ actors }, info) => {
  const { owner } = actors;
  const title = marker("retained support draft");
  await fillGeneral(owner, title);
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  await owner.page.route("**/api/media", async (route) => { await gate; await route.continue(); });
  try {
    await owner.page.locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
    await expect(owner.page.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
    await owner.page.locator("form").evaluate((form: HTMLFormElement) => form.requestSubmit());
    expect(await db.supportEnquiry.count({ where: { title } })).toBe(0);
    release();
    await expect(owner.page.getByRole("img", { name: "Screenshot or photo, photo 1", exact: true })).toBeVisible();
  } finally { release(); }
  const photo = owner.page.getByRole("img", { name: "Screenshot or photo, photo 1", exact: true });
  const ref = await photo.getAttribute("src");
  await owner.page.getByLabel("Title", { exact: true }).fill(" ");
  await owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(owner.page.getByText("Title is required.", { exact: true })).toBeVisible();
  await owner.page.getByLabel("Title", { exact: true }).fill(title);
  await owner.page.route("**/api/enquiries", (route) => route.fulfill({ status: 503, json: { error: { message: "Support temporarily unavailable" } } }));
  await owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(owner.page.getByText("Support temporarily unavailable", { exact: true })).toBeVisible();
  await owner.page.unroute("**/api/enquiries");
  await owner.page.route("**/api/enquiries", (route) => route.abort("failed"));
  await owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(owner.page.getByText(/We could not reach the server/)).toBeVisible();
  await expect(owner.page.getByLabel("Title", { exact: true })).toHaveValue(title);
  await expect(owner.page.getByLabel("Message", { exact: true })).toHaveValue("Please help with this enquiry.");
  await expect(photo).toHaveAttribute("src", ref!);
  expect(await db.supportEnquiry.count({ where: { title } })).toBe(0);
  await screenshot(owner.page, info, "uc21-send-failure-retains-screenshot-and-draft.png");
  await owner.page.unroute("**/api/enquiries");
  await owner.page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(owner.page).toHaveURL(/\/support$/);
  const stored = await db.supportEnquiry.findFirstOrThrow({ where: { title } });
  expect(stored.attachment_ref).toBe(ref);
});
