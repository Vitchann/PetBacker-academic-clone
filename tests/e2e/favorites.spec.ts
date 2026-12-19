import { expect } from "@playwright/test";
import { ok, PASSWORD } from "./helpers";
import { listedService, ownerDb, test } from "./owner-fixtures";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";

test.afterAll(() => ownerDb.$disconnect());

test("W13: guest Save preserves its login return path and private favorite writes require auth", async ({ page, request }) => {
  const listing = await listedService();
  const path = `/api/favorites/${listing.listing_id}`;
  expect((await request.put(path)).status()).toBe(401);
  expect((await request.delete(path)).status()).toBe(401);
  await page.goto(`/services/${listing.listing_id}`);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(`/services/${listing.listing_id}`);
});

test("W13: favorites persist through reload/logout/login, stay account-scoped and can be removed from the list", async ({ ownerSession }) => {
  const listing = await listedService();
  const owner = await ownerSession({ register: "Favorites Owner" });
  const other = await ownerSession({ register: "Favorites Other" });
  const { page, api } = owner;
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/${listing.listing_id}`);
    let puts = 0;
    const watch = (request: { url(): string; method(): string }) => { if (request.url().includes("/api/favorites/") && request.method() === "PUT") puts++; };
    page.on("request", watch);
    await page.getByRole("button", { name: "Save", exact: true }).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
    page.off("request", watch);
    expect(puts).toBe(1);
    await page.reload();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.goto("/favorites");
    await expect(page.getByRole("link", { name: listing.title, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove from favorites" })).toBeVisible();
    await other.page.goto("/favorites");
    await expect(other.page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await ok(other.api("DELETE", `/favorites/${listing.listing_id}`));
    await page.reload();
    await expect(page.getByRole("link", { name: listing.title, exact: true })).toBeVisible();
    await ok(api("POST", "/auth/logout"));
    await page.goto("/favorites");
    await expect(page).toHaveURL(/\/login\?next=/);
    await ok(api("POST", "/auth/login", { email: owner.email, password: PASSWORD }));
    await page.goto("/favorites");
    await expect(page.getByRole("link", { name: listing.title, exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Remove from favorites" }).click();
    await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await page.goto(`/services/${listing.listing_id}`);
    await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("W14: concurrent PUT/DELETE are idempotent; two tabs refresh from the database", async ({ ownerSession }) => {
  const listing = await listedService();
  const { page, api, email } = await ownerSession({ register: "Concurrent Favorites" });
  const user = await ownerDb.user.findUniqueOrThrow({ where: { email } });
  const path = `/favorites/${listing.listing_id}`;
  const additions = await Promise.all(Array.from({ length: 20 }, () => api("PUT", path)));
  expect(additions.map((r) => r.status)).toEqual(Array(20).fill(200));
  expect(await ownerDb.favorite.count({ where: { user_id: user.user_id, listing_id: listing.listing_id } })).toBe(1);
  const removals = await Promise.all(Array.from({ length: 10 }, () => api("DELETE", path)));
  expect(removals.map((r) => r.status)).toEqual(Array(10).fill(200));
  expect(await ownerDb.favorite.count({ where: { user_id: user.user_id, listing_id: listing.listing_id } })).toBe(0);
  const other = await page.context().newPage();
  await page.goto(`/services/${listing.listing_id}`);
  await other.goto(`/services/${listing.listing_id}`);
  await page.bringToFront();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
  await other.bringToFront();
  await expect(other.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
  await other.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(other.getByRole("button", { name: "Save", exact: true })).toBeVisible();
  await page.bringToFront();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toBeVisible();
  await other.close();
});

test("W14: Save/remove failure displays a retryable error without changing confirmed state", async ({ ownerSession }) => {
  const listing = await listedService();
  const { page, api, email } = await ownerSession({ register: "Favorites Retry" });
  const user = await ownerDb.user.findUniqueOrThrow({ where: { email } });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/services/${listing.listing_id}`);
  let fail = true;
  await page.route(`**/api/favorites/${listing.listing_id}`, async (route) => {
    if (fail) return route.fulfill({ status: 503, json: { error: { message: "Favorites are unavailable. Try again." } } });
    await route.continue();
  });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Favorites are unavailable. Try again.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");
  expect((await page.getByRole("button", { name: "Share", exact: true }).boundingBox())!.height).toBeLessThanOrEqual(52);
  expect(await ownerDb.favorite.count({ where: { user_id: user.user_id } })).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  fail = false;
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
  await page.goto("/favorites");
  fail = true;
  await page.getByRole("button", { name: "Remove from favorites" }).click();
  await expect(page.getByText("Favorites are unavailable. Try again.")).toBeVisible();
  await expect(page.getByRole("link", { name: listing.title, exact: true })).toBeVisible();
  expect(await ownerDb.favorite.count({ where: { user_id: user.user_id } })).toBe(1);
  fail = false;
  await page.getByRole("button", { name: "Remove from favorites" }).click();
  await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
  await ok(api("PUT", `/favorites/${listing.listing_id}`));
  await page.goto(`/services/${listing.listing_id}`);
  await page.route(`**/api/favorites/${listing.listing_id}`, (route) => route.abort());
  await page.getByRole("button", { name: "Saved", exact: true }).click();
  await expect(page.getByText("We could not reach the server. Check your connection and try again.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await ownerDb.favorite.count({ where: { user_id: user.user_id } })).toBe(1);
});

test("W14 independent: closed/invalid services cannot be newly saved; old closed favorites remain removable", async ({ ownerSession }) => {
  const { page, api, email } = await ownerSession({ register: "Closed Favorite Owner" });
  const fixture = await discoveryFixtures();
  try {
    await ok(api("PUT", `/favorites/${fixture.low.listing_id}`));
    await ownerDb.serviceListing.update({ where: { listing_id: fixture.low.listing_id }, data: { display_status: "Closed" } });
    expect((await api("PUT", `/favorites/${fixture.low.listing_id}`)).status).toBe(404);
    expect((await api("PUT", "/favorites/not-a-uuid")).status).toBe(404);
    await page.goto("/favorites");
    await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await ok(api("DELETE", `/favorites/${fixture.low.listing_id}`));
    const user = await ownerDb.user.findUniqueOrThrow({ where: { email } });
    expect(await ownerDb.favorite.count({ where: { user_id: user.user_id } })).toBe(0);
  } finally {
    await retireDiscoveryFixtures();
    await discoveryDb.$disconnect();
  }
});

test("W14: a saved Hidden service persists read-only, stays account-scoped and remains removable", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Hidden Favorites Owner" });
  const other = await ownerSession({ register: "Hidden Favorites Other" });
  const f = await discoveryFixtures();
  try {
    await ok(owner.api("PUT", `/favorites/${f.low.listing_id}`));
    await ownerDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Hidden" } });
    for (const width of [390, 768, 1440]) {
      await owner.page.setViewportSize({ width, height: 900 });
      await owner.page.goto("/favorites");
      await expect(owner.page.getByRole("link", { name: f.low.title, exact: true })).toBeVisible();
      await expect(owner.page.getByText("This listing is not accepting new requests.", { exact: true })).toBeVisible();
      await expect(owner.page.getByRole("button", { name: "Remove from favorites" })).toBeVisible();
      expect(await owner.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await owner.page.getByRole("link", { name: f.low.title, exact: true }).click();
      await expect(owner.page.getByRole("heading", { name: f.low.title })).toBeVisible();
      await expect(owner.page.getByRole("link", { name: "Contact Now" })).toHaveCount(0);
      expect((await owner.api("POST", "/requests", { category: "Pet Boarding", targetListingId: f.low.listing_id })).status).toBe(422);
    }
    await other.page.goto("/favorites");
    await expect(other.page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await ok(other.api("DELETE", `/favorites/${f.low.listing_id}`));
    await owner.page.goto("/favorites");
    await owner.page.getByRole("button", { name: "Remove from favorites" }).click();
    await expect(owner.page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    await owner.page.reload();
    await expect(owner.page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
    const user = await ownerDb.user.findUniqueOrThrow({ where: { email: owner.email } });
    expect(await ownerDb.favorite.count({ where: { user_id: user.user_id } })).toBe(0);
  } finally { await retireDiscoveryFixtures(); await discoveryDb.$disconnect(); }
});
