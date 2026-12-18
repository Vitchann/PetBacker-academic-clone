import { expect } from "@playwright/test";
import { test, ownerDb } from "./owner-fixtures";
import { BACKER, iso, ok, payment, quoteFor, submittedRequest } from "./helpers";

test.afterAll(() => ownerDb.$disconnect());
const revision = (quantity: number, unitAmount: number) => ({ items: [{ itemType: "Revised care", unit: "night", quantity, unitAmount }] });

test("W32/W34: failed old version permits concurrent cancellation; preserve all versions and reject new actions", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Version Cancel Failure" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(612), end: iso(614) });
  const q = await quoteFor(backer.api, id, "75000");
  const pending = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q, "unresolved")));
  await ok(backer.api("PUT", `/quotations/${q.id}`, revision(1, 180000)));
  await owner.page.goto(`/requests/${id}`);
  await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toBeDisabled();
  await ok(owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "failure" }));
  await owner.page.getByRole("button", { name: "Refresh quotes", exact: true }).click();
  await expect(owner.page.getByRole("button", { name: "Cancel request", exact: true })).toBeEnabled();
  const cancelled = await Promise.all([owner.api("POST", `/requests/${id}/cancel`), owner.api("POST", `/requests/${id}/cancel`)]);
  expect(cancelled.map((r) => r.status).sort()).toEqual([200, 409]);
  expect((await backer.api("PUT", `/quotations/${q.id}`, revision(1, 200000))).status).toBe(409);
  const current = await ok(owner.api("GET", `/quotations/${q.id}`));
  expect((await owner.api("POST", `/quotations/${q.id}/pay`, payment(current))).status).toBe(409);
  const job = await ok(backer.api("GET", `/jobs/${id}`));
  expect(job.quotation.editable).toBe(false);
  expect((await backer.api("POST", `/conversations/${job.conversationId}/messages`, { body: "Cannot contact after cancellation" })).status).toBe(409);
  await ok(owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" })); // terminal Failed remains Failed
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Cancelled");
  expect(await ownerDb.quotationItem.count({ where: { quotation_id: q.id } })).toBe(2);
  expect(await ownerDb.payment.count({ where: { booking_id: pending.bookingId } })).toBe(1);
  expect((await ownerDb.payment.findUniqueOrThrow({ where: { payment_id: pending.paymentId } })).status).toBe("Failed");
});

for (const outcome of ["success", "failure"] as const) {
  test(`W32: cancellation races reconcile ${outcome} after a real quotation revision`, async ({ ownerSession }) => {
    const owner = await ownerSession({ register: `Version Reconcile Race ${outcome}` });
    const backer = await ownerSession({ email: BACKER });
    const id = await submittedRequest(owner.api, { start: iso(outcome === "success" ? 620 : 624), end: iso(outcome === "success" ? 622 : 626) });
    const q = await quoteFor(backer.api, id, "75000");
    const pending = await ok(owner.api("POST", `/quotations/${q.id}/pay`, payment(q, "unresolved")));
    await ok(backer.api("PUT", `/quotations/${q.id}`, revision(1, 180000)));
    const [cancel, reconcile] = await Promise.all([
      owner.api("POST", `/requests/${id}/cancel`),
      owner.api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome }),
    ]);
    expect(reconcile.status).toBe(200);
    if (outcome === "success") {
      expect([409, 422]).toContain(cancel.status);
      expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Hired");
      expect((await ok(owner.api("GET", `/bookings/${pending.bookingId}`)))).toMatchObject({ quotationVersion: 1, amount: "150000.00", currency: "VND", status: "Confirmed" });
    } else {
      expect([200, 422]).toContain(cancel.status);
      if (cancel.status === 422) await ok(owner.api("POST", `/requests/${id}/cancel`));
      expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Cancelled");
    }
    const p = await ownerDb.payment.findUniqueOrThrow({ where: { payment_id: pending.paymentId } });
    expect([p.quotation_id, p.quotation_version, p.amount.toFixed(2), p.currency, p.status]).toEqual([q.id, 1, "150000.00", "VND", outcome === "success" ? "Succeeded" : "Failed"]);
    expect(await ownerDb.payment.count({ where: { booking_id: pending.bookingId } })).toBe(1);
  });
}

