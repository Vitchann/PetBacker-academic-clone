import { expect, test } from "@playwright/test";
import { BACKER, closeSessions, iso, ok, payment, quoteFor, session, submittedRequest } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

const revised = (quantity: number, unitAmount: number) => ({
  items: [{ itemType: "Pet Boarding", unit: "night", quantity, unitAmount }],
});

test("BR-05: same total still needs review, pending success accepts the original lines", async ({ browser }) => {
  const { api: owner, page } = await session(browser, { register: "Version Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const id = await submittedRequest(owner, { start: iso(86), end: iso(88) });
  const first = await quoteFor(backer, id);
  const path = `/quotations/${first.id}`;
  await page.goto(path + "/book?version=1");
  await page.getByLabel("Demo card").check();
  await page.getByLabel(/I have reviewed/).check();
  await ok(backer("PUT", path, revised(3, 100000)));
  await page.getByRole("button", { name: /^Pay / }).click();
  await page.getByRole("button", { name: "Review latest charges" }).click();
  await expect(page.getByText(/Charges · Quote v2/)).toBeVisible();
  await expect(page.getByLabel(/I have reviewed/)).not.toBeChecked();
  expect((await owner("POST", path + "/pay", payment(first))).status).toBe(409);
  const second = (await ok(backer("GET", "/jobs/" + id))).quotation;
  expect(second).toMatchObject({ version: 2, total: first.total });
  const pending = await ok(owner("POST", path + "/pay", payment(second, "unresolved")));
  expect((await ok(backer("GET", "/jobs/" + id))).quotation.editable).toBe(true);
  await ok(backer("PUT", path, revised(4, 120000)));
  const third = (await ok(backer("GET", "/jobs/" + id))).quotation;
  expect((await owner("POST", path + "/pay", payment(third))).status).toBe(422);
  const reconcile = () => ok(owner("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" }));
  expect((await reconcile()).requestStatus).toBe("Hired");
  await reconcile();
  for (const view of [owner, backer]) {
    const booking = await ok(view("GET", "/bookings/" + pending.bookingId));
    expect(booking).toMatchObject({ amount: "300000.00", quotationVersion: 2 });
    expect(booking.items).toHaveLength(1);
    expect(booking.items[0]).toMatchObject({ quantity: "3", unitAmount: "100000.00" });
  }
  expect((await ok(backer("GET", "/jobs/" + id))).quotation).toMatchObject({ version: 2, editable: false });
  expect((await backer("PUT", path, revised(5, 90000))).status).toBe(409);
});

test("BR-05: failed reconciliation allows a fresh attempt at the revised price", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Retry Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const id = await submittedRequest(owner, { start: iso(90), end: iso(91) });
  const q = await quoteFor(backer, id);
  const path = `/quotations/${q.id}`;
  const pending = await ok(owner("POST", path + "/pay", payment(q, "unresolved")));
  await ok(backer("PUT", path, revised(1, 250000)));
  await ok(owner("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "failure" }));
  await ok(backer("PUT", path, revised(1, 260000)));
  const latest = (await ok(backer("GET", "/jobs/" + id))).quotation;
  const paid = await ok(owner("POST", path + "/pay", payment(latest)));
  expect(paid.bookingId).toBe(pending.bookingId);
  const booking = await ok(owner("GET", "/bookings/" + paid.bookingId));
  expect(booking.payments).toMatchObject([
    { version: 1, amount: "300000.00", status: "Failed" },
    { version: 3, amount: "260000.00", status: "Succeeded" },
  ]);
});

