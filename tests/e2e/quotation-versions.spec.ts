import { expect, test } from "@playwright/test";
import { BACKER, closeSessions, iso, ok, payment, quoteFor, session, submittedRequest, uploadPetPhoto } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

const revised = (quantity: number, unitAmount: number) => ({
  items: [{ itemType: "Pet Boarding", unit: "night", quantity, unitAmount }],
});

test("R-04: equivalent decimal amounts reuse one payment, different charges conflict", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Decimal Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const id = await submittedRequest(owner, { start: iso(112), end: iso(114) });
  const q = await quoteFor(backer, id, "75000");
  const path = `/quotations/${q.id}`;
  const body = payment(q);
  expect(q.total).toBe("150000.00");
  const pay = (expectedAmount: string | number) => owner("POST", path + "/pay", { ...body, expectedAmount });
  const first = await ok(pay("150000"));
  expect(first.paymentStatus).toBe("Succeeded");
  for (const amount of ["150000.00", "150000.0", "150000", 150000]) {
    expect(await ok(pay(amount))).toEqual(first);
  }
  expect((await pay("150000.01")).status).toBe(409);
  expect((await owner("POST", path + "/pay", { ...body, expectedVersion: q.version + 1 })).status).toBe(409);
  expect((await pay("150000.001")).status).toBe(400);
  expect((await pay("invalid")).status).toBe(400);
  expect((await ok(owner("GET", path))).payments).toHaveLength(1);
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

test("BR-03: check directed pets on submit and after the policy changes", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Policy Owner" });
  const { api: backer } = await session(browser, { email: "bao@petcare.test" });
  const listing = (await ok(owner("GET", "/listings?category=Pet+Boarding"))).items.find((l: { title: string }) => l.title === "Cozy Cat Home");
  for (const [species, weightBand] of [["Bird", "1-5kg"], ["Cat", "20-40kg"]]) {
    const pet = await ok(owner("POST", "/pets", { name: "Test pet", species, weightBand, photos: [await uploadPetPhoto(owner)] }));
    const draft = await ok(owner("POST", "/requests", {
      category: "Pet Boarding", location: "Ho Chi Minh City", startsAt: iso(97), endsAt: iso(99), pickupRequired: false,
      targetListingId: listing.id, petIds: [pet.id],
    }));
    expect((await owner("POST", `/requests/${draft.id}/submit`)).status).toBe(422);
  }
  const id = await submittedRequest(owner, { listingId: listing.id, start: iso(98), end: iso(99) });
  const q = await quoteFor(backer, id);
  const update = { ...listing, currency: listing.rates[0].currency };
  await ok(backer("PUT", "/listings/" + listing.id, { ...update, petPolicies: [{ species: "Dog", weightBand: null }] }));
  try {
    expect((await owner("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(422);
  } finally {
    await ok(backer("PUT", "/listings/" + listing.id, update));
  }
});

test("UC-29: search and status stay active in the calendar", async ({ browser }) => {
  const { page } = await session(browser, { email: BACKER });
  await page.goto("/jobs");
  await page.getByRole("tab", { name: /Negotiating/ }).click();
  await page.getByRole("searchbox").fill("MissingJob999999");
  await page.getByRole("button", { name: "View calendar" }).click();
  await expect(page.getByRole("tab", { name: /Negotiating/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: /, [1-9][0-9]* jobs?$/ })).toHaveCount(0);
  await expect(page.getByText("No matching jobs on this day.")).toBeVisible();
});

test("UC-25/26: preview is read-only and both sharing options use the public URL", async ({ browser }) => {
  const { page } = await session(browser, { email: BACKER });
  for (const name of ["Share", "Get more recommendations"]) {
    await page.goto("/listings");
    await page.getByRole("button", { name: "More options for Happy Paws Boarding" }).click();
    const link = page.getByRole("link", { name: "Preview web listing" });
    const url = new URL((await link.getAttribute("href"))!, page.url());
    if (name === "Share") {
      const [preview] = await Promise.all([page.waitForEvent("popup"), link.click()]);
      await expect(preview.getByRole("button", { name: "Contact Now" }).first()).toBeDisabled();
      await expect(preview.getByRole("link", { name: "Manage your listing" })).toHaveCount(0);
      await preview.close();
    }
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByLabel("Listing link")).toHaveValue(url.origin + url.pathname);
  }
});

test("UC-31: declining a general request leaves the other Backer free to quote", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "General Owner" });
  const { api: a } = await session(browser, { email: BACKER });
  const { api: b } = await session(browser, { email: "bao@petcare.test" });
  const id = await submittedRequest(owner, { start: iso(106), end: iso(108) });
  await ok(a("POST", "/jobs/" + id + "/decline"));
  expect((await a("POST", "/jobs/" + id + "/interest")).status).toBeGreaterThanOrEqual(400);
  expect((await quoteFor(b, id)).total).toBe("300000.00");
});
