import { expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { test, ownerDb } from "./owner-fixtures";
import { BACKER, iso, ok, payment, quoteFor, submittedRequest } from "./helpers";
import { ownerDraft } from "./request-evidence";

test.afterAll(() => ownerDb.$disconnect());
const out = ".local/w1-t14-t16";
async function evidence(name: string, value: unknown) {
  await mkdir(out, { recursive: true });
  await writeFile(`${out}/${name}.json`, JSON.stringify(value, null, 2));
}

test("T16: confirmation identifies the request; Keep preserves it; duplicate UI cancellation has one effect", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Confirmation" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(480), end: iso(482) });
  await quoteFor(backer.api, id);
  const before = await ownerDb.serviceRequest.findUniqueOrThrow({ where: { request_id: id }, include: { pets: true, quotations: { include: { items: true } }, conversations: true } });
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(`RQ-${id.slice(0, 8).toUpperCase()}`);
  await dialog.getByRole("button", { name: "Keep request", exact: true }).click();
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Submitted");
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  let posts = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  await page.route(`**/api/requests/${id}/cancel`, async route => { posts++; await gate; await route.continue(); });
  try {
    await dialog.getByRole("button", { name: "Cancel request", exact: true }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toBeDisabled();
    await page.waitForTimeout(200);
    expect(posts).toBe(1);
    release();
    await expect(page.getByText("You cancelled this request. Backers can no longer respond to it.", { exact: true })).toBeVisible();
  } finally { release(); }
  const after = await ownerDb.serviceRequest.findUniqueOrThrow({ where: { request_id: id }, include: { pets: true, quotations: { include: { items: true } }, conversations: true } });
  expect(after).toEqual({ ...before, status: "Cancelled" });
  await expect(page.getByRole("link", { name: "Book it", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View messages", exact: true })).toHaveCount(1);
  await page.goto("/requests");
  await expect(page.getByTestId(`request-card-${id}`)).toContainText("Cancelled");
  await evidence("cancel-history", { posts, requestId: id, status: after.status, quotes: after.quotations.map(q => q.quotation_id), pets: after.pets.map(p => p.pet_id), conversations: after.conversations.map(c => c.conversation_id) });
});

test("T16: backend rejects other Owner, Backer, anonymous, draft and Hired cancellation", async ({ ownerSession, request }) => {
  const owner = await ownerSession({ register: "Cancel Permissions" });
  const other = await ownerSession({ register: "Cancel Outsider" });
  const backer = await ownerSession({ email: BACKER });
  const draft = await ownerDraft(owner.api);
  expect((await owner.api("POST", `/requests/${draft.id}/cancel`)).status).toBe(409);
  const id = await submittedRequest(owner.api, { start: iso(484), end: iso(486) });
  for (const actor of [other, backer]) expect((await actor.api("POST", `/requests/${id}/cancel`)).status).toBe(404);
  expect((await request.post(`/api/requests/${id}/cancel`)).status()).toBe(401);
  const q = await quoteFor(backer.api, id);
  const paid = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q)));
  expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(409);
  await owner.page.goto(`/requests/${id}`);
  await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  await expect(owner.page.getByRole("link", { name: "View booking", exact: true })).toHaveAttribute("href", `/bookings/${paid.bookingId}`);
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Hired");
});

test("T16: HTTP/network failures re-read state before retry and keep the confirmation context", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Retry" });
  const id = await submittedRequest(owner.api, { start: iso(488), end: iso(490) });
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  const dialog = page.getByRole("dialog");
  let reads = 0;
  await page.route(`**/api/requests/${id}`, async route => { reads++; await route.continue(); });
  for (const kind of ["http", "network"]) {
    await page.route(`**/api/requests/${id}/cancel`, route => kind === "http" ? route.fulfill({ status: 503, json: { error: { message: "Cancellation unavailable" } } }) : route.abort("failed"));
    await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("The request is still open");
    await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toBeEnabled();
    await expect(dialog).toContainText(`RQ-${id.slice(0, 8).toUpperCase()}`);
    expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Submitted");
    await page.unroute(`**/api/requests/${id}/cancel`);
  }
  expect(reads).toBe(2);
  await page.setViewportSize({ width: 390, height: 900 });
  await mkdir(`${out}/screenshots`, { recursive: true });
  await page.screenshot({ path: `${out}/screenshots/cancel-retry-390.png`, fullPage: true });
  await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
});

test("T16: lost response after commit is recovered as Cancelled without a second POST", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Lost Response" });
  const id = await submittedRequest(owner.api, { start: iso(492), end: iso(494) });
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  let posts = 0;
  await page.route(`**/api/requests/${id}/cancel`, async route => { posts++; await route.fetch(); await route.abort("failed"); });
  await page.getByRole("dialog").getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(posts).toBe(1);
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Cancelled");
});

test("T16: unknown outcome blocks another cancel until status can be checked", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Unknown" });
  const id = await submittedRequest(owner.api, { start: iso(496), end: iso(498) });
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  let posts = 0;
  await page.route(`**/api/requests/${id}/cancel`, route => { posts++; return route.abort("failed"); });
  await page.route(`**/api/requests/${id}`, route => route.abort("failed"));
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Check request status", exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Check request status", exact: true }).click();
  expect(posts).toBe(1);
  await page.unroute(`**/api/requests/${id}`);
  await page.unroute(`**/api/requests/${id}/cancel`);
  await dialog.getByRole("button", { name: "Check request status", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toBeEnabled();
  await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
});

test("T16: stale Owner tab recovers a concurrent cancellation; API repeats have one winner", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Two Tabs" });
  const tab = await owner.page.context().newPage();
  const id = await submittedRequest(owner.api, { start: iso(500), end: iso(502) });
  await tab.goto(`/requests/${id}`);
  await tab.getByRole("button", { name: "Cancel request", exact: true }).click();
  const results = await Promise.all([owner.api("POST", `/requests/${id}/cancel`), owner.api("POST", `/requests/${id}/cancel`)]);
  expect(results.map(r => r.status).sort()).toEqual([200, 409]);
  await tab.getByRole("dialog").getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(tab.getByText("You cancelled this request.", { exact: false })).toBeVisible();
  expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(409);
});

test("T16: existing Pending payment blocks cancellation; failure permits it and success leads to booking", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Payment Guard" });
  const backer = await ownerSession({ email: BACKER });
  for (const outcome of ["failure", "success"] as const) {
    const id = await submittedRequest(owner.api, { start: iso(outcome === "failure" ? 504 : 508), end: iso(outcome === "failure" ? 506 : 510) });
    const q = await quoteFor(backer.api, id);
    const pending = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q, "unresolved")));
    await owner.page.goto(`/requests/${id}`);
    await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toBeDisabled();
    await expect(owner.page.getByRole("link", { name: "Check payment result", exact: true })).toHaveAttribute("href", `/quotations/${q.id}/book`);
    await expect(owner.page.getByText(/awaiting a payment result/)).toContainText("300,000 VND");
    expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(422);
    await ok(owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome }));
    await owner.page.reload();
    if (outcome === "success") {
      await expect(owner.page.getByRole("link", { name: "View booking", exact: true })).toHaveAttribute("href", `/bookings/${pending.bookingId}`);
      await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
      expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(409);
    } else {
      await owner.page.getByRole("button", { name: "Cancel request", exact: true }).click();
      await owner.page.getByRole("dialog").getByRole("button", { name: "Cancel request", exact: true }).click();
      await expect(owner.page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
      const stored = await ownerDb.booking.findUniqueOrThrow({ where: { booking_id: pending.bookingId }, include: { payments: true } });
      expect(stored.status).toBe("Cancelled");
      expect(stored.payments).toHaveLength(1);
      expect(stored.payments[0].status).toBe("Failed");
    }
  }
});

test("T16: cancel racing a quote or payment leaves one consistent terminal outcome and stops new actions", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Races" });
  const backer = await ownerSession({ email: BACKER });
  const bao = await ownerSession({ email: "bao@petcare.test" });
  const id = await submittedRequest(owner.api, { start: iso(512), end: iso(514) });
  const q = await quoteFor(backer.api, id);
  const job = await ok(bao.api("GET", `/jobs/${id}`));
  const send = { listingId: job.listings[0].id, items: [{ itemType: "Care", unit: "night", quantity: "2", unitAmount: "170000" }] };
  const race = await Promise.all([owner.api("POST", `/requests/${id}/cancel`), bao.api("POST", `/jobs/${id}/quotation`, send)]);
  expect(race[0].status).toBe(200);
  // A Backer without an existing quote loses visibility if cancellation wins first.
  expect([200, 404, 409]).toContain(race[1].status);
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Cancelled");
  const count = await ownerDb.quotation.count({ where: { request_id: id } });
  expect([404, 409]).toContain((await bao.api("POST", `/jobs/${id}/quotation`, send)).status);
  expect((await backer.api("PUT", `/quotations/${q.id}`, { items: send.items })).status).toBe(409);
  expect([404, 409]).toContain((await bao.api("POST", `/jobs/${id}/interest`)).status);
  const c = await ownerDb.conversation.findFirstOrThrow({ where: { request_id: id, backer: { user: { email: BACKER } } } });
  expect((await backer.api("POST", `/conversations/${c.conversation_id}/messages`, { body: "late message" })).status).toBe(409);
  expect((await owner.api("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(409);
  for (const [method, path, body] of [["POST", `/requests/${id}/submit`, undefined], ["PATCH", `/requests/${id}`, { notes: "late" }], ["DELETE", `/requests/${id}`, undefined]] as const) expect((await owner.api(method, path, body)).status).toBe(409);
  expect(await ownerDb.quotation.count({ where: { request_id: id } })).toBe(count);
  await owner.page.goto(`/quotations/${q.id}/book`);
  await expect(owner.page.getByText("its quotes can no longer be booked", { exact: false })).toBeVisible();
  for (let n = 0; n < 2; n++) {
    const target = await submittedRequest(owner.api, { start: iso(516 + n * 4), end: iso(518 + n * 4) });
    const quote = await quoteFor(backer.api, target);
    const result = await Promise.all([owner.api("POST", `/requests/${target}/cancel`), owner.api("POST", `/quotations/${quote.id}/pay`, payment(quote))]);
    expect(result[1].status === 200 ? [409, 422] : [200]).toContain(result[0].status);
    expect([200, 409]).toContain(result[1].status);
    const stored = await ownerDb.serviceRequest.findUniqueOrThrow({ where: { request_id: target }, include: { booking: { include: { payments: true } } } });
    const paid = stored.booking?.payments.some(p => p.status === "Succeeded") ?? false;
    expect(stored.status === "Hired").toBe(paid);
    expect(["Hired", "Cancelled"]).toContain(stored.status);
    if (stored.status === "Cancelled") expect(paid).toBe(false);
  }
  await evidence("cancel-race", { requestId: id, raceStatuses: race.map(r => r.status), retainedQuotes: count });
});

test("T16: payment started after confirmation opens must be checked again before retry", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Stale Payment" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(528), end: iso(530) });
  const q = await quoteFor(backer.api, id);
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request", exact: true }).click();
  const pending = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q, "unresolved")));
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("awaiting a payment result");
  await expect(dialog.getByRole("link", { name: "Check payment result", exact: true })).toHaveAttribute("href", `/quotations/${q.id}/book`);
  await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  await ok(owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "failure" }));
  await dialog.getByRole("button", { name: "Check request status", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Cancel request", exact: true })).toBeEnabled();
  await dialog.getByRole("button", { name: "Cancel request", exact: true }).click();
  await expect(page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
});

test("T16: successful payment blocks cancellation even if request/booking labels are inconsistent", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Cancel Paid Integrity" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(532), end: iso(534) });
  const q = await quoteFor(backer.api, id);
  const paid = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q)));
  const original = await ownerDb.booking.findUniqueOrThrow({ where: { booking_id: paid.bookingId }, include: { payments: true } });
  // Fault fixture in the dedicated DB only; labels alone must not allow UC-16 on paid data.
  try {
    await ownerDb.serviceRequest.update({ where: { request_id: id }, data: { status: "Submitted" } });
    await ownerDb.booking.update({ where: { booking_id: paid.bookingId }, data: { status: "PendingPayment", confirmed_at: null } });
    expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(409);
    expect((await ownerDb.serviceRequest.findUniqueOrThrow({ where: { request_id: id } })).status).toBe("Submitted");
    expect(await ownerDb.payment.findMany({ where: { booking_id: paid.bookingId } })).toEqual(original.payments);
  } finally {
    await ownerDb.booking.update({ where: { booking_id: paid.bookingId }, data: { status: original.status, confirmed_at: original.confirmed_at } });
    await ownerDb.serviceRequest.update({ where: { request_id: id }, data: { status: "Hired" } });
  }
});
