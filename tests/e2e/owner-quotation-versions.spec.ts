import { expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { test, ownerDb } from "./owner-fixtures";
import { BACKER, iso, ok, payment, quoteFor, submittedRequest } from "./helpers";

test.afterAll(() => ownerDb.$disconnect());
const revision = (quantity: number, unitAmount: number) => ({ items: [{ itemType: "Revised care", unit: "night", quantity, unitAmount }] });
const evidence = ".local/w1-qv-integration/screenshots";

test("W27: current version only, same-total stale link and stale consent cannot create a payment", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "W27 Version Review" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(600), end: iso(602) });
  const first = await quoteFor(backer.api, id);
  await owner.page.goto(`/requests/${id}`);
  const card = owner.page.getByTestId("quote-card");
  await expect(card).toContainText("Quote v1");
  await expect(card.getByRole("link", { name: "Book it", exact: true })).toHaveAttribute("href", `/quotations/${first.id}/book?version=1`);
  await card.getByRole("link", { name: "Book it", exact: true }).click();
  await owner.page.getByLabel("Demo card").check();
  await owner.page.getByLabel(/I have reviewed/).check();
  expect((await ok(backer.api("PUT", `/quotations/${first.id}`, revision(3, 100000)))).version).toBe(2);
  await owner.page.getByRole("button", { name: /^Pay / }).click();
  await expect(owner.page.getByText(/Backer changed this quotation/)).toBeVisible();
  expect(await ownerDb.payment.count({ where: { booking: { request_id: id } } })).toBe(0);
  expect((await owner.api("POST", `/quotations/${first.id}/pay`, { ...payment(first), expectedAmount: "300000.00" })).status).toBe(409);
  expect((await owner.api("POST", `/quotations/${first.id}/pay`, { ...payment(first), expectedVersion: 2, expectedAmount: "1.00" })).status).toBe(409);
  await owner.page.getByRole("button", { name: "Review latest charges" }).click();
  await expect(owner.page.getByText("Charges · Quote v2", { exact: true })).toBeVisible();
  await expect(owner.page.getByLabel(/I have reviewed/)).not.toBeChecked();
  await owner.page.goto(`/quotations/${first.id}/book?version=1`);
  await expect(owner.page.getByText(/The quote has changed/)).toBeVisible();
  await expect(owner.page.getByLabel(/I have reviewed/)).not.toBeChecked();
  await mkdir(evidence, { recursive: true });
  for (const width of [390, 768, 1440]) {
    await owner.page.setViewportSize({ width, height: 900 });
    expect(await owner.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await owner.page.screenshot({ path: `${evidence}/stale-version-${width}.png`, fullPage: true });
  }
  await owner.page.goto(`/requests/${id}`);
  await expect(card).toContainText("Quote v2");
  await expect(card).toContainText("3 night × 100,000 VND");
  await expect(card).not.toContainText("150,000 VND");
  await expect(card.getByTestId("quotation-total")).toHaveText("300,000 VND");
  await expect(card.getByRole("link", { name: "Book it", exact: true })).toHaveAttribute("href", `/quotations/${first.id}/book?version=2`);
  const lines = await ownerDb.quotationItem.findMany({ where: { quotation_id: first.id }, orderBy: { version: "asc" } });
  expect(lines.map((i) => i.version)).toEqual([1, 2]);
  expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(0);
});

for (const outcome of ["success", "failure"] as const) {
  test(`W28/W29/W32: pending old version locks the whole request; reconcile ${outcome} preserves real snapshots`, async ({ ownerSession }) => {
    const owner = await ownerSession({ register: `Version Pending ${outcome}` });
    const backer = await ownerSession({ email: BACKER });
    const other = await ownerSession({ email: "bao@petcare.test" });
    const stranger = await ownerSession({ register: "Foreign Version Payment" });
    const id = await submittedRequest(owner.api, { start: iso(outcome === "success" ? 604 : 608), end: iso(outcome === "success" ? 606 : 610) });
    const q = await quoteFor(backer.api, id, "75000"); // one confirmed attempt: 150k VND
    const q2 = await quoteFor(other.api, id, "99000");
    const body = payment(q, "unresolved");
    const pending = await ok(owner.api("POST", `/quotations/${q.id}/pay`, body));
    await ok(backer.api("PUT", `/quotations/${q.id}`, revision(1, 180000)));
    const current = (await ok(owner.api("GET", `/quotations/${q.id}`)));
    expect(current).toMatchObject({ version: 2, total: "180000.00", requestStatus: "Submitted" });
    expect((await owner.api("POST", `/quotations/${q.id}/pay`, payment(current))).status).toBe(422);
    expect((await owner.api("POST", `/quotations/${q2.id}/pay`, payment(q2))).status).toBe(422);
    expect((await owner.api("POST", `/quotations/${q.id}/pay`, { ...body, expectedVersion: 2, expectedAmount: current.total })).status).toBe(409);
    expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(422);
    for (const participant of [backer, other, stranger]) {
      expect((await participant.api("GET", `/quotations/${q.id}`)).status).toBe(404);
      expect((await participant.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome })).status).toBe(404);
    }
    await owner.page.goto(`/quotations/${q2.id}/book?version=${q2.version}`);
    await expect(owner.page.getByText(/pending payment of 150,000 VND/)).toBeVisible();
    await expect(owner.page.getByText(/for a different quote/)).toBeVisible();
    await expect(owner.page.getByRole("button", { name: /^Pay / })).toHaveCount(0);
    await owner.page.goto(`/requests/${id}`);
    await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toBeDisabled();
    await mkdir(evidence, { recursive: true });
    for (const width of [390, 768, 1440]) {
      await owner.page.setViewportSize({ width, height: 900 });
      expect(await owner.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await owner.page.screenshot({ path: `${evidence}/pending-${outcome}-${width}.png`, fullPage: true });
    }
    const original = await ownerDb.payment.findUniqueOrThrow({ where: { payment_id: pending.paymentId } });
    const reconcile = () => owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome });
    await ok(reconcile());
    await ok(reconcile());
    expect((await ok(owner.api("POST", `/quotations/${q.id}/pay`, body)))).toMatchObject({ paymentId: pending.paymentId, paymentStatus: outcome === "success" ? "Succeeded" : "Failed" });
    const preserved = await ownerDb.payment.findUniqueOrThrow({ where: { payment_id: pending.paymentId } });
    expect([preserved.quotation_id, preserved.quotation_version, preserved.amount.toFixed(2), preserved.currency, preserved.attempt_key]).toEqual([original.quotation_id, original.quotation_version, "150000.00", "VND", body.attemptKey]);
    if (outcome === "success") {
      const b = await ok(owner.api("GET", `/bookings/${pending.bookingId}`));
      expect(b).toMatchObject({ quotationId: q.id, quotationVersion: 1, amount: "150000.00", currency: "VND", status: "Confirmed" });
      expect(b.items).toHaveLength(1);
      expect(b.items[0]).toMatchObject({ quantity: "2", unitAmount: "75000.00" });
      expect((await owner.api("POST", `/requests/${id}/cancel`)).status).toBe(409);
      await owner.page.reload();
      await expect(owner.page.getByRole("link", { name: "View booking", exact: true })).toHaveAttribute("href", `/bookings/${pending.bookingId}`);
      await expect(owner.page.locator(`[data-quotation-id="${q.id}"]`)).toContainText("Quote v1");
    } else {
      expect((await owner.api("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(409);
      await owner.page.goto(`/quotations/${q.id}/book?version=1`);
      await expect(owner.page.getByText("Charges · Quote v2", { exact: true })).toBeVisible();
      await expect(owner.page.getByLabel(/I have reviewed/)).not.toBeChecked();
      await owner.page.getByLabel("Demo card").check();
      await owner.page.getByLabel(/I have reviewed/).check();
      const response = owner.page.waitForResponse((r) => r.url().endsWith(`/quotations/${q.id}/pay`) && r.request().method() === "POST");
      await owner.page.getByRole("button", { name: /^Try again / }).click();
      const paid = (await (await response).json()).data;
      expect(paid.bookingId).toBe(pending.bookingId);
      await expect(owner.page).toHaveURL(new RegExp(`/bookings/${pending.bookingId}\\?paid=1$`));
      const rows = await ownerDb.payment.findMany({ where: { booking_id: pending.bookingId }, orderBy: { created_at: "asc" } });
      expect(rows.map((p) => [p.quotation_version, p.amount.toFixed(2), p.currency, p.status])).toEqual([[1, "150000.00", "VND", "Failed"], [2, "180000.00", "VND", "Succeeded"]]);
      expect(rows[1].attempt_key).not.toBe(body.attemptKey);
    }
    expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(1);
    expect(await ownerDb.payment.count({ where: { booking_id: pending.bookingId, status: "Succeeded" } })).toBe(1);
    const rows = await ownerDb.payment.findMany({ where: { booking_id: pending.bookingId }, orderBy: { created_at: "asc" } });
    await writeFile(`${evidence}/snapshots-${outcome}.json`, JSON.stringify({ requestId: id, booking: await ownerDb.booking.findUnique({ where: { booking_id: pending.bookingId } }), payments: rows }, null, 2));
  });
}

test("T15: response lost after pending commit resends the same attempt key without a second charge", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Version Lost Response" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(616), end: iso(618) });
  const q = await quoteFor(backer.api, id);
  await owner.page.goto(`/quotations/${q.id}/book?version=${q.version}`);
  await owner.page.getByLabel("Demo card").check();
  await owner.page.getByLabel("Result stays unresolved").check();
  await owner.page.getByLabel(/I have reviewed/).check();
  const bodies: { attemptKey: string; expectedVersion: number; expectedAmount: string }[] = [];
  await owner.page.route(`**/api/quotations/${q.id}/pay`, async (route) => {
    bodies.push(route.request().postDataJSON());
    if (bodies.length === 1) { await route.fetch(); await route.abort("failed"); }
    else await route.continue();
  });
  await owner.page.getByRole("button", { name: /^Pay / }).click();
  await expect(owner.page.getByText(/could not reach the server/)).toBeVisible();
  await owner.page.getByRole("button", { name: /^Pay / }).click();
  await expect(owner.page.getByText("Payment result not confirmed yet", { exact: true })).toBeVisible();
  expect(bodies).toHaveLength(2);
  expect(bodies[1]).toMatchObject({ attemptKey: bodies[0].attemptKey, expectedVersion: q.version, expectedAmount: q.total });
  expect(await ownerDb.payment.count({ where: { booking: { request_id: id } } })).toBe(1);
});
