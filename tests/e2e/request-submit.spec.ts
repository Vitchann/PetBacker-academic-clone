import { expect } from "@playwright/test";
import { test, ownerDb, listedService } from "./owner-fixtures";
import { BACKER, ok, quoteFor, uploadPetPhoto } from "./helpers";
import { ownerDraft, requestEvidence } from "./request-evidence";

test.afterAll(() => ownerDb.$disconnect());

test("T12: concurrent/repeated Submit is atomic, Owner-scoped and creates only one targeted conversation", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Atomic Submit" });
  const other = await ownerSession({ register: "Foreign Submit" });
  const listing = await listedService("Happy Paws Boarding");
  for (const target of [undefined, listing.listing_id]) {
    const { id } = await ownerDraft(owner.api, target);
    expect((await other.api("POST", `/requests/${id}/submit`)).status).toBe(404);
    const responses = await Promise.all(Array.from({ length: 6 }, () => owner.api("POST", `/requests/${id}/submit`)));
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409, 409]);
    const saved = await ok(owner.api("GET", `/requests/${id}`));
    expect(saved.status).toBe("Submitted");
    expect((await owner.api("POST", `/requests/${id}/submit`)).status).toBe(409);
    expect((await ok(owner.api("GET", `/requests/${id}`))).submittedAt).toBe(saved.submittedAt);
    expect(await ownerDb.conversation.count({ where: { request_id: id } })).toBe(target ? 1 : 0);
    expect(await ownerDb.booking.count({ where: { request_id: id } })).toBe(0);
    expect(await ownerDb.quotation.count({ where: { request_id: id } })).toBe(0);
  }
  expect(await ownerDb.serviceRequest.count({ where: { owner: { email: owner.email } } })).toBe(2);
});

test("T12: double click, pending UI and a second tab converge on the same submitted request", async ({ ownerSession }) => {
  const { page, api, email } = await ownerSession({ register: "Two Tab Submit" });
  const { id } = await ownerDraft(api);
  const second = await page.context().newPage();
  await page.goto(`/requests/new?draft=${id}`);
  await second.goto(`/requests/new?draft=${id}`);
  let release!: () => void; let started!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const received = new Promise<void>((r) => { started = r; });
  let posts = 0;
  await page.route(`**/api/requests/${id}/submit`, async (route) => {
    posts++;
    const response = await route.fetch(); started(); await gate; await route.fulfill({ response });
  });
  await page.getByRole("button", { name: "Submit", exact: true }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await received;
  await expect(page.getByRole("button", { name: "Submit", exact: true })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Request submitted" })).toHaveCount(0);
  await requestEvidence(page, "submit-pending-1440");
  await second.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(second).toHaveURL(new RegExp(`/requests/${id}$`));
  release();
  await expect(page.getByRole("heading", { name: "Request submitted" })).toBeVisible();
  expect(posts).toBe(1);
  expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
});

for (const unavailableRead of [false, true]) {
  test(`T12: lost Submit response recovers same ID; status read unavailable=${unavailableRead}`, async ({ ownerSession }) => {
    const { page, api, email } = await ownerSession({ register: "Lost Submit Response" });
    await page.setViewportSize({ width: unavailableRead ? 390 : 768, height: 900 });
    const { id } = await ownerDraft(api);
    await page.goto(`/requests/new?draft=${id}`);
    let committed = false; let posts = 0;
    await page.route("**/api/requests/**", async (route) => {
      if (route.request().method() === "POST" && route.request().url().endsWith(`/${id}/submit`)) {
        posts++; await route.fetch(); committed = true; await route.abort("failed");
      } else if (committed && unavailableRead && route.request().method() === "GET") await route.abort("failed");
      else await route.continue();
    });
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    if (unavailableRead) {
      await expect(page.getByRole("button", { name: "Check submission", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Edit notes", exact: true })).toBeDisabled();
      await expect(page.getByLabel("Additional notes")).toHaveCount(0);
      await requestEvidence(page, "submit-unknown-390");
      await page.unroute("**/api/requests/**");
      await page.getByRole("button", { name: "Check submission", exact: true }).click();
    }
    await expect(page).toHaveURL(new RegExp(`/requests/${id}$`));
    await page.reload();
    await expect(page.getByRole("heading", { name: "Waiting for quotes" })).toBeVisible();
    await page.goto(`/requests/new?draft=${id}`);
    await expect(page).toHaveURL(new RegExp(`/requests/${id}$`));
    expect(posts).toBe(1);
    expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
    expect((await ok(api("GET", `/requests/${id}`))).status).toBe("Submitted");
  });
}

test("T12: a newer saved draft must be reviewed; missing fields return to the editable step", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Latest Submit Review" });
  const { id } = await ownerDraft(api);
  await page.goto(`/requests/new?draft=${id}`);
  await ok(api("PATCH", `/requests/${id}`, { notes: "Changed in another tab", pickupRequired: true }));
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("This draft changed. Review the latest saved details before submitting.", { exact: true })).toBeVisible();
  await expect(page.locator("dl")).toContainText("Changed in another tab");
  expect((await ok(api("GET", `/requests/${id}`))).status).toBe("Draft");
  await ok(api("PATCH", `/requests/${id}`, { location: "" }));
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("Enter where you need the service.", { exact: true })).toBeVisible();
  await page.getByLabel("Where do you need the service?").fill("Ho Chi Minh City");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Request submitted" })).toBeVisible();
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ status: "Submitted", notes: "Changed in another tab", pickupRequired: true });
});

test("T12: a write between review GET and locked Submit is rejected without sending unseen data", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Submit Review Race" });
  const { id } = await ownerDraft(api);
  await page.goto(`/requests/new?draft=${id}`);
  await page.route(`**/api/requests/${id}/submit`, async (route) => {
    await ok(api("PATCH", `/requests/${id}`, { notes: "Changed between GET and POST" }));
    await route.continue();
  });
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("This draft changed. Review the latest saved details before submitting.", { exact: true })).toBeVisible();
  expect((await ok(api("GET", `/requests/${id}`))).status).toBe("Draft");
  await expect(page.locator("dl")).toContainText("Changed between GET and POST");
  expect(await ownerDb.conversation.count({ where: { request_id: id } })).toBe(0);
  await page.unroute(`**/api/requests/${id}/submit`);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Request submitted" })).toBeVisible();
});

test("T12/W3: every Backer sees submitted Jobs; matching listings can quote preferred requests", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "W3 Recipient Owner" });
  const b1 = await ownerSession({ email: BACKER });
  const b2 = await ownerSession({ email: "bao@petcare.test" });
  const unmatched = await ownerSession({ email: "thao@petcare.test" });
  const general = await ownerDraft(owner.api);
  await ok(owner.api("POST", `/requests/${general.id}/submit`));
  for (const backer of [b1, b2]) {
    const jobs = await ok(backer.api("GET", "/jobs"));
    expect(jobs.some((j: { requestId: string }) => j.requestId === general.id)).toBe(true);
    await backer.page.goto(`/jobs/${general.id}`);
    await expect(backer.page.getByRole("heading", { name: "Job Summary" })).toBeVisible();
    expect((await ok(backer.api("GET", `/jobs/${general.id}`))).directed).toBe(false);
  }
  expect((await ok(unmatched.api("GET", `/jobs/${general.id}`))).canRespond).toBe(false);
  expect((await ok(unmatched.api("GET", "/jobs"))).some((j: { requestId: string }) => j.requestId === general.id)).toBe(true);
  await quoteFor(b1.api, general.id, "150000");
  await quoteFor(b2.api, general.id, "180000");
  expect(await ok(owner.api("GET", `/requests/${general.id}`))).toMatchObject({ status: "Submitted", quotationCount: 2, milestone: "Receiving quotes" });
  const listing = await listedService("Happy Paws Boarding");
  const targeted = await ownerDraft(owner.api, listing.listing_id);
  await ok(owner.api("POST", `/requests/${targeted.id}/submit`));
  expect((await ok(b1.api("GET", `/jobs/${targeted.id}`))).directed).toBe(true);
  expect((await ok(b2.api("GET", `/jobs/${targeted.id}`))).canRespond).toBe(true);
  expect((await ok(b2.api("GET", "/jobs"))).some((j: { requestId: string }) => j.requestId === targeted.id)).toBe(true);
  await quoteFor(b2.api, targeted.id, "180000");
  expect((await ok(owner.api("GET", `/requests/${targeted.id}`))).quotationCount).toBe(1);
  await owner.page.goto(`/requests/${general.id}`);
  await expect(owner.page.getByTestId("quote-card")).toHaveCount(2);
  await requestEvidence(owner.page, "general-two-backer-quotes-1440");
});

test("New Backer with a matching listing sees existing and future requests", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Marketplace Owner" });
  const backer = await ownerSession({ register: "Marketplace Backer" });
  const existing = await ownerDraft(owner.api);
  await ok(owner.api("POST", `/requests/${existing.id}/submit`));
  const photos = await Promise.all(Array.from({ length: 4 }, () => uploadPetPhoto(backer.api)));
  await ok(backer.api("POST", "/listings", {
    category: "Pet Boarding", title: "New Backer Cat Boarding", description: "Cat boarding for demo requests.",
    location: "District 1, Ho Chi Minh City", capacity: 4, currency: "VND",
    petPolicies: [{ species: "Cat", weightBand: "1-5kg" }],
    care: { emergencyTransport: false },
    rates: [{ label: "Pet Boarding", amount: 150000, unit: "night" }],
    petPhotos: photos.slice(0, 3), placePhotos: photos.slice(3),
  }));
  const visible = await ok(backer.api("GET", "/jobs"));
  expect(visible.find((j: { requestId: string }) => j.requestId === existing.id)).toMatchObject({ canQuote: true, label: "Available" });
  await quoteFor(backer.api, existing.id);
  expect((await ok(backer.api("GET", `/jobs/${existing.id}`))).label).toBe("Quote sent");
  const future = await ownerDraft(owner.api);
  await ok(owner.api("POST", `/requests/${future.id}/submit`));
  expect((await ok(backer.api("GET", "/jobs"))).some((j: { requestId: string }) => j.requestId === future.id)).toBe(true);
});
