import { expect, test } from "@playwright/test";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";

test.afterAll(() => discoveryDb.$disconnect());
test.afterEach(retireDiscoveryFixtures);

test("W02–04: species/weight share one policy, prices are numeric, status filtering and empty state", async ({ page }) => {
  const f = await discoveryFixtures();
  const href = `/services?category=Pet+Boarding&location=${f.city}&species=Cat&weight=1-5kg`;
  await page.goto(`${href}&sort=price-asc`);
  const cards = page.locator("article h3");
  await expect(cards).toHaveText([f.low.title, f.high.title, f.usd.title]);
  await expect(page.locator("article").first()).toContainText("90,000");
  await expect(page.locator("article").last()).toContainText("USD 5");
  await expect(page.locator("article").last()).toContainText("/ night");
  await page.goto(`${href}&sort=price-desc`);
  await expect(cards).toHaveText([f.usd.title, f.high.title, f.low.title]);
  await page.goto(`/services?location=${f.city}&species=Cat&weight=20-40kg`);
  await expect(page.getByText("No services match these filters")).toBeVisible();
  await expect(page.getByRole("link", { name: "Clear filters", exact: true }).last()).toHaveAttribute("href", "/services");
  await discoveryDb.listingPetPolicy.create({ data: { listing_id: f.high.listing_id, species: "Cat", weight_band: null } });
  await page.reload();
  await expect(cards).toHaveText([f.high.title]);
});

test("W03: desktop/mobile URL, app back, browser history, reload, new tab and pagination", async ({ page, context }) => {
  const f = await discoveryFixtures();
  for (let n = 0; n < 8; n++) await f.create(`Extra ${n}`, 200000 + n);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const href = `/services?category=Pet+Boarding&location=${f.city}&species=Cat&weight=1-5kg&sort=price-asc`;
    await page.goto(href);
    if (width < 1024) await page.getByRole("button", { name: /^Filters/ }).click();
    const form = width < 1024 ? page.getByRole("dialog") : page.getByRole("complementary").filter({ has: page.getByLabel("Sort by") });
    await expect(form.getByLabel("Location", { exact: true })).toHaveValue(f.city);
    await expect(form.getByLabel("Pet type", { exact: true })).toHaveValue("Cat");
    await expect(form.getByLabel("Pet size", { exact: true })).toHaveValue("1-5kg");
    await form.getByLabel("Sort by").selectOption("price-desc");
    await form.getByRole("button", { name: "Show results" }).click();
    await expect(page).toHaveURL(/sort=price-desc/);
    await page.getByRole("link", { name: "Next", exact: true }).click();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    const resultsUrl = page.url();
    await page.locator("article h3 a").first().click();
    await page.getByRole("link", { name: "Back to results" }).click();
    await expect(page).toHaveURL(resultsUrl);
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Page 2 of 2")).toBeVisible();
    const other = await context.newPage();
    await other.goto(resultsUrl);
    await expect(other.locator("article h3")).toHaveText(await page.locator("article h3").allTextContents());
    await other.close();
    await page.goBack(); // detail
    await expect(page.getByRole("link", { name: "Back to results" })).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(resultsUrl);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const invalid of ["1.5", "Infinity", "-2"]) {
    await page.goto(`/services?location=${f.city}&page=${invalid}`);
    await expect(page.locator("article")).toHaveCount(9);
    await expect(page.getByText("Page 1 of 2")).toBeVisible();
  }
});

test("W03: a slow previous navigation cannot overwrite the latest search", async ({ page }) => {
  const f = await discoveryFixtures();
  await page.goto(`/services?location=${f.city}`);
  await page.route("**/services?**", async (route) => {
    if (new URL(route.request().url()).searchParams.get("species") === "Rabbit") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue().catch(() => {});
  });
  await page.getByLabel("Pet type", { exact: true }).selectOption("Rabbit");
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page.getByRole("status").filter({ visible: true })).toHaveText("Loading services…");
  await page.getByLabel("Pet type", { exact: true }).selectOption("Cat");
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/species=Cat/);
  await expect(page.locator("article")).toHaveCount(3);
  await page.waitForTimeout(1000);
  await expect(page.getByLabel("Pet type", { exact: true })).toHaveValue("Cat");
  await expect(page.locator("article")).toHaveCount(3);
});
