import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";
import { BACKER, ok, paidBooking, session } from "./helpers";

test.afterAll(() => discoveryDb.$disconnect());
test.afterEach(retireDiscoveryFixtures);

test("W05/W08: public details, real photos/fallback, policy, main rate, Share and correct Backer", async ({ page, context }) => {
  const f = await discoveryFixtures();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/${f.low.listing_id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(f.low.title);
    await expect(page.getByRole("img", { name: `${f.low.title}, photo 1 of 2` })).toBeVisible();
    await page.getByRole("button", { name: "Show photo 2" }).click();
    await expect(page.getByRole("img", { name: "Service photo unavailable" }).first()).toBeVisible();
    await page.getByRole("button", { name: "Show photo 1" }).click();
    await expect(page.getByRole("img", { name: `${f.low.title}, photo 1 of 2` })).toBeVisible();
    await expect(page.getByText("Cat 1-5kg", { exact: true })).toBeVisible();
    await expect(page.getByText("Dog 20-40kg", { exact: true })).toBeVisible();
    await expect(page.getByText("Takes up to 3 pets at a time.")).toBeVisible();
    await expect(page.getByText("Always supervised")).toBeVisible();
    await expect(page.getByText("No reviews yet").first()).toBeVisible();
    const rates = page.locator("section").filter({ has: page.getByRole("heading", { name: "Service rates" }) });
    await expect(rates.locator(".font-semibold").first()).toHaveText("Pet Boarding");
    await expect(rates).toContainText("90,000");
    await expect(rates).toContainText("Optional pickup");
    await page.getByRole("button", { name: "Share", exact: true }).click();
    const share = await page.getByLabel("Listing link").inputValue();
    expect(new URL(share).pathname).toBe(`/services/${f.low.listing_id}`);
    const shared = await context.newPage();
    await shared.goto(share);
    await expect(shared.getByRole("heading", { level: 1 })).toHaveText(f.low.title);
    await shared.close();
    await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("link", { name: new RegExp(f.backer.display_name) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(f.backer.display_name);
    await expect(page.locator("article h3")).toHaveCount(3);
    await expect(page.getByText("Public biography")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const listing of [f.high, f.usd]) {
    await page.goto(`/services/${listing.listing_id}`);
    await expect(page.getByRole("img", { name: "Service photo unavailable" }).first()).toBeVisible();
  }
  for (const id of ["not-a-uuid", randomUUID(), f.closed.listing_id]) {
    await page.goto(`/services/${id}`);
    await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Contact Now" })).toHaveCount(0);
  }
  await page.goto(`/services/${f.hidden.listing_id}`);
  await expect(page.getByText("This listing is hidden and does not appear in search results.")).toBeVisible();
});

test("W08: rating/count include reviews beyond the latest 50 without leaking booking/private data", async ({ page }) => {
  const f = await discoveryFixtures();
  const owner = await discoveryDb.user.findUniqueOrThrow({ where: { email: "owner@petcare.test" } });
  const starts = new Date("2026-01-01T00:00:00Z");
  const ends = new Date("2026-01-02T00:00:00Z");
  for (let n = 0; n < 51; n++) {
    const request = await discoveryDb.serviceRequest.create({ data: {
      owner_id: owner.user_id, category_id: f.category.category_id, status: "Hired", service_location: "PRIVATE ADDRESS SENTINEL",
      notes: "PRIVATE BOOKING NOTES SENTINEL", starts_at: starts, ends_at: ends, submitted_at: starts, pickup_required: false,
    } });
    const quote = await discoveryDb.quotation.create({ data: { request_id: request.request_id, listing_id: f.low.listing_id, status: "Accepted", currency: "VND", sent_at: starts } });
    await discoveryDb.booking.create({ data: {
      request_id: request.request_id, quotation_id: quote.quotation_id, starts_at: starts, ends_at: ends, agreed_amount: 90000, currency: "VND",
      status: "Closed", confirmed_at: starts, completed_at: ends,
      review: { create: { rating: n === 0 ? 1 : 5, comment: `Historical public review ${n}`, created_at: new Date(ends.getTime() + n * 1000) } },
    } });
  }
  for (const href of [`/services/${f.low.listing_id}`, `/backers/${f.backer.user_id}`]) {
    await page.goto(href);
    await expect(page.getByText("Showing the latest 50 of 51 reviews.")).toBeVisible();
    await expect(page.getByText("4.9", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Historical public review 0", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Historical public review 50", { exact: true })).toBeVisible();
    const html = await page.content();
    for (const secret of ["PRIVATE ADDRESS SENTINEL", "PRIVATE BOOKING NOTES SENTINEL", owner.email, f.backer.email, "password_hash", "auth_ref", "payment_id"]) expect(html).not.toContain(secret);
  }
  await page.goto(`/services/${f.high.listing_id}`);
  await expect(page.getByText("No reviews yet").first()).toBeVisible();
  await expect(page.getByText("Historical public review 50", { exact: true })).toHaveCount(0);
});

test("W08: one valid W2 closure review appears once on listing and profile after reload", async ({ browser, page }) => {
  const owner = await session(browser, { register: "Discovery Review Owner" });
  const backer = await session(browser, { email: BACKER });
  try {
    const listing = await discoveryDb.serviceListing.findFirstOrThrow({ where: { title: "Happy Paws Boarding" } });
    const before = await discoveryDb.review.count({ where: { booking: { quotation: { listing_id: listing.listing_id } } } });
    const { bookingId } = await paidBooking(owner.api, backer.api, { listingId: listing.listing_id });
    await ok(backer.api("POST", `/bookings/${bookingId}/complete`));
    const comment = `Public closure review ${randomUUID()}`;
    await ok(owner.api("POST", `/bookings/${bookingId}/close`, { rating: 5, comment }));
    expect((await owner.api("POST", `/bookings/${bookingId}/close`, { rating: 5, comment })).status).not.toBe(200);
    expect(await discoveryDb.review.count({ where: { booking_id: bookingId } })).toBe(1);
    expect(await discoveryDb.review.count({ where: { booking: { quotation: { listing_id: listing.listing_id } } } })).toBe(before + 1);
    for (const href of [`/services/${listing.listing_id}`, `/backers/${listing.backer_id}`]) {
      await page.goto(href);
      await page.reload();
      await expect(page.getByText(comment, { exact: true })).toHaveCount(1);
    }
  } finally {
    await owner.page.context().close();
    await backer.page.context().close();
  }
});
