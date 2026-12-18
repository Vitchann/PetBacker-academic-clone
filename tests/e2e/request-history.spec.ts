import { expect } from "@playwright/test";
import { test, ownerDb, listedService } from "./owner-fixtures";
import { BACKER, ok, payment, quoteFor } from "./helpers";
import { ownerDraft, requestEvidence } from "./request-evidence";

test.afterAll(() => ownerDb.$disconnect());

test("T13: empty/foreign requests, persisted milestones, real quote counts and paid booking links agree", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Request History Owner" });
  const stranger = await ownerSession({ register: "Foreign History Owner" });
  const backer = await ownerSession({ email: BACKER });
  const { page, api } = owner;
  await page.goto("/requests");
  await expect(page.getByRole("heading", { name: "You have no requests yet" })).toBeVisible();
  const listing = await listedService("Happy Paws Boarding");
  const { id } = await ownerDraft(api, listing.listing_id);
  const card = () => page.getByTestId(`request-card-${id}`);
  await page.reload();
  await expect(card()).toContainText("Preparing");
  await expect(card().getByRole("link", { name: "Pet Boarding", exact: true })).toHaveAttribute("href", `/requests/new?draft=${id}`);
  await expect(card()).toContainText("Sent to: Linh Pham");
  await stranger.page.goto("/requests");
  await expect(stranger.page.getByRole("heading", { name: "You have no requests yet" })).toBeVisible();
  for (const path of [`/requests/${id}`, "/requests/not-a-uuid"]) {
    await stranger.page.goto(path);
    await expect(stranger.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  }
  expect((await stranger.api("GET", `/requests/${id}`)).status).toBe(404);
  await ok(api("POST", `/requests/${id}/submit`));
  await ok(backer.api("POST", `/jobs/${id}/interest`));
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ status: "Submitted", milestone: "Open", quotationCount: 0 });
  await page.reload();
  await expect(card()).toContainText("Open");
  await expect(card()).toContainText("Waiting for quotes");
  await page.goto(`/requests/${id}`);
  await expect(page.getByRole("heading", { name: "Waiting for quotes" })).toBeVisible();
  await expect(page.getByTestId("quote-card")).toHaveCount(0);
  const quote = await quoteFor(backer.api, id);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/requests");
    await expect(card()).toContainText("Receiving quotes");
    await expect(card()).toContainText("Compare 1 quote");
    await requestEvidence(page, `request-list-${width}`);
    await page.goto(`/requests/${id}`);
    await expect(page.getByTestId("quote-card")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Book it", exact: true })).toHaveAttribute("href", `/quotations/${quote.id}/book?version=${quote.version}`);
    await expect(page.locator("aside")).toContainText("Linh Pham");
    await requestEvidence(page, `request-detail-${width}`);
  }
  const pending = await ok(api("POST", `/quotations/${quote.id}/pay`, payment(quote, "unresolved")));
  await page.goto("/requests");
  await expect(card()).toContainText("Receiving quotes");
  await expect(card().getByRole("link", { name: "Pet Boarding", exact: true })).toHaveAttribute("href", `/requests/${id}`);
  await page.goto(`/requests/${id}`);
  await expect(page.getByText("Payment not completed", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "View booking", exact: true })).toHaveCount(0);
  await ok(api("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" }));
  expect((await ok(api("GET", `/requests/${id}`))).status).toBe("Hired");
  await page.goto("/requests");
  await expect(card()).toContainText("Hired");
  await expect(card()).toContainText("Booking: Scheduled");
  await expect(card().getByRole("link", { name: "Pet Boarding", exact: true })).toHaveAttribute("href", `/bookings/${pending.bookingId}`);
  await requestEvidence(page, "request-hired-list-1440");
  await page.goto(`/requests/${id}`);
  await expect(page.getByRole("link", { name: "View booking", exact: true })).toHaveAttribute("href", `/bookings/${pending.bookingId}`);
  await expect(page.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Book it", exact: true })).toHaveCount(0);
  expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(1);
});

test("T13: Cancelled keeps quotes/history while stopping Submit, Book it and new responses", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Cancelled Request History" });
  const backer = await ownerSession({ email: BACKER });
  const { id } = await ownerDraft(api);
  await ok(api("POST", `/requests/${id}/submit`));
  await quoteFor(backer.api, id);
  await ok(api("POST", `/requests/${id}/cancel`));
  await page.goto("/requests");
  await expect(page.getByTestId(`request-card-${id}`)).toContainText("Cancelled");
  await expect(page.getByTestId(`request-card-${id}`)).toContainText("1 quote received");
  await page.goto(`/requests/${id}`);
  await page.reload();
  await expect(page.getByText("You cancelled this request. Backers can no longer respond to it.", { exact: true })).toBeVisible();
  await expect(page.getByTestId("quote-card")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Book it", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel request", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View messages", exact: true })).toHaveCount(1);
  expect((await api("POST", `/requests/${id}/submit`)).status).toBe(409);
  expect((await backer.api("POST", `/jobs/${id}/interest`)).status).toBe(409);
  await page.setViewportSize({ width: 390, height: 900 });
  await requestEvidence(page, "request-cancelled-390");
});
