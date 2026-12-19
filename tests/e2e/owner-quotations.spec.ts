import { expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { test, ownerDb } from "./owner-fixtures";
import { BACKER, iso, ok, payment, quoteFor, submittedRequest, type Client } from "./helpers";

test.afterAll(() => ownerDb.$disconnect());

async function sentQuote(backer: Client, requestId: string, items: unknown[]) {
  await ok(backer("POST", `/jobs/${requestId}/interest`));
  const job = await ok(backer("GET", `/jobs/${requestId}`));
  const sent = await ok(backer("POST", `/jobs/${requestId}/quotation`, { listingId: job.listings[0].id, items }));
  return { id: sent.quotationId as string, conversationId: sent.conversationId as string, listingId: job.listings[0].id as string };
}

test("T14: compare zero, one and two real sent quotes; exclude interest and protect Owner data", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Quote Comparison" });
  const linh = await ownerSession({ email: BACKER });
  const bao = await ownerSession({ email: "bao@petcare.test" });
  const other = await ownerSession({ register: "Foreign Quotes" });
  const id = await submittedRequest(owner.api, { start: iso(460), end: iso(462) });
  const page = owner.page;
  await ok(linh.api("POST", `/jobs/${id}/interest`));
  await page.goto(`/requests/${id}`);
  await expect(page.getByRole("heading", { name: "Waiting for quotes" })).toBeVisible();
  await expect(page.getByTestId("quote-card")).toHaveCount(0);
  const q1 = await sentQuote(linh.api, id, [
    { itemType: "Pet Boarding", unit: "night", quantity: "2", unitAmount: "150000" },
    { itemType: "Pet pickup", unit: "trip", quantity: "0.5", unitAmount: "80001" },
  ]);
  await page.reload();
  await expect(page.getByTestId("quote-card")).toHaveCount(1);
  const a = page.locator(`[data-quotation-id="${q1.id}"]`);
  await expect(a).toContainText("Sent");
  await expect(a.getByTestId("quotation-total")).toHaveText("340,001 VND");
  await expect(a).toContainText("0.5 trip × 80,001 VND");
  await expect(a).toContainText("40,001 VND");
  const q2 = await sentQuote(bao.api, id, [{ itemType: "Pet Boarding", unit: "night", quantity: "3", unitAmount: "120000" }]);
  await page.reload();
  await expect(page.getByTestId("quote-card")).toHaveCount(2);
  const b = page.locator(`[data-quotation-id="${q2.id}"]`);
  await expect(b.getByTestId("quotation-total")).toHaveText("360,000 VND");
  for (const [card, q, name] of [[a, q1, "Linh Pham"], [b, q2, "Bao Do"]] as const) {
    const row = await ownerDb.quotation.findUniqueOrThrow({ where: { quotation_id: q.id }, include: { listing: true, items: true } });
    expect(row.request_id).toBe(id);
    await expect(card.getByRole("link", { name, exact: true })).toHaveAttribute("href", `/backers/${row.listing.backer_id}`);
    await expect(card.getByRole("link", { name: "Message", exact: true })).toHaveAttribute("href", `/messages/${q.conversationId}`);
    await expect(card.locator(`a[href="/services/${q.listingId}"]`)).toHaveCount(1);
  }
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await mkdir(".local/w1-t14-t16/screenshots", { recursive: true });
    await page.screenshot({ path: `.local/w1-t14-t16/screenshots/quotes-${width}.png`, fullPage: true });
  }
  await other.page.goto(`/requests/${id}`);
  await expect(other.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  await expect(other.page.getByTestId("quote-card")).toHaveCount(0);
  for (const q of [q1, q2]) expect((await other.api("GET", `/quotations/${q.id}`)).status).toBe(404);
});

test("T14: decimal currency and missing unit keep server amounts and currency", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Currency Comparison" });
  const backer = await ownerSession({ email: BACKER });
  const id = await submittedRequest(owner.api, { start: iso(464), end: iso(466) });
  const q = await quoteFor(backer.api, id);
  // Currency/nullable unit are supported schema inputs; isolate this test quote, not shared listing/seed data.
  await ownerDb.quotation.update({ where: { quotation_id: q.id }, data: { currency: "USD" } });
  await ok(backer.api("PUT", `/quotations/${q.id}`, { items: [
    { itemType: "Daily care", unit: null, quantity: "3", unitAmount: "0.10" },
    { itemType: "Pickup", unit: "trip", quantity: "1", unitAmount: "0.20" },
  ] }));
  await owner.page.goto(`/requests/${id}`);
  const card = owner.page.getByTestId("quote-card");
  await expect(card.getByTestId("quote-headline-total")).toHaveText("USD 0.50");
  await expect(card.getByTestId("quotation-total")).toHaveText("USD 0.50");
  await expect(card).toContainText("USD 0.30");
  await expect(card).not.toContainText("VND");
  await owner.page.setViewportSize({ width: 390, height: 900 });
  expect(await owner.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("T15: Book it selects B2 by ID after reorder; returning from profile refreshes the complete live quote", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Select Correct Backer" });
  const linh = await ownerSession({ email: BACKER });
  const bao = await ownerSession({ email: "bao@petcare.test" });
  const id = await submittedRequest(owner.api, { start: iso(468), end: iso(470) });
  const a = await quoteFor(linh.api, id, "150000");
  const b = await quoteFor(bao.api, id, "180000");
  const page = owner.page;
  await page.goto(`/requests/${id}`);
  await expect(page.getByTestId("quote-card").first()).toHaveAttribute("data-quotation-id", a.id);
  await ok(linh.api("PUT", `/quotations/${a.id}`, { items: [{ itemType: "Revised boarding", quantity: "2", unit: "night", unitAmount: "160000" }] }));
  await page.getByRole("button", { name: "Refresh quotes", exact: true }).click();
  await expect(page.getByTestId("quote-card").first()).toHaveAttribute("data-quotation-id", b.id);
  const bCard = page.locator(`[data-quotation-id="${b.id}"]`);
  await bCard.getByRole("link", { name: "Book it", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/quotations/${b.id}/book\\?version=1$`));
  await expect(page.getByText("Bao Do", { exact: true })).toBeVisible();
  await expect(page.getByTestId("quotation-total")).toHaveText("360,000 VND");
  expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(0);
  expect((await ok(owner.api("GET", `/requests/${id}`))).status).toBe("Submitted");
  await page.getByRole("link", { name: "Back to quotes", exact: true }).click();
  await bCard.getByRole("link", { name: "Bao Do", exact: true }).click();
  const current = [{ itemType: "New whole offer", unit: "night", quantity: "3", unitAmount: "140000" }];
  await ok(bao.api("PUT", `/quotations/${b.id}`, { items: current }));
  await page.goBack();
  await expect(bCard.getByTestId("quotation-total")).toHaveText("420,000 VND");
  await expect(bCard).toContainText("3 night × 140,000 VND");
  await expect(bCard).toContainText("New whole offer");
  await expect(bCard).not.toContainText("180,000 VND");
  const provider = await ownerDb.user.findUniqueOrThrow({ where: { email: bao.email } });
  const conversation = await ownerDb.conversation.findUniqueOrThrow({ where: { request_id_backer_id: { request_id: id, backer_id: provider.user_id } } });
  await bCard.getByRole("link", { name: "Message", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/messages/${conversation.conversation_id}$`));
  await page.goBack();
  await bCard.getByRole("link", { name: "Book it", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/quotations/${b.id}/book\\?version=2$`));
  await expect(page.getByTestId("quotation-total")).toHaveText("420,000 VND");
  expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(0);
});

test("T15: only paid confirmation makes the selected quote Accepted and hides Book it", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Quote Acceptance" });
  const linh = await ownerSession({ email: BACKER });
  const bao = await ownerSession({ email: "bao@petcare.test" });
  const id = await submittedRequest(owner.api, { start: iso(472), end: iso(474) });
  const a = await quoteFor(linh.api, id);
  const b = await quoteFor(bao.api, id, "170000");
  const paid = await ok(owner.api("POST", `/quotations/${b.id}/pay`, payment(b)));
  await owner.page.goto(`/requests/${id}`);
  await expect(owner.page.locator(`[data-quotation-id="${b.id}"]`).getByText("Accepted", { exact: true })).toBeVisible();
  await expect(owner.page.locator(`[data-quotation-id="${a.id}"]`).getByText("Sent", { exact: true })).toBeVisible();
  await expect(owner.page.getByRole("link", { name: "Book it", exact: true })).toHaveCount(0);
  await expect(owner.page.getByRole("link", { name: "View booking", exact: true })).toHaveAttribute("href", `/bookings/${paid.bookingId}`);
  const booking = await ownerDb.booking.findUniqueOrThrow({ where: { booking_id: paid.bookingId } });
  expect(booking.quotation_id).toBe(b.id);
});
