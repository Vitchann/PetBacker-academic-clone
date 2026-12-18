import { expect, test, type Page } from "@playwright/test";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";
import { OWNER, PASSWORD, session, uniqueEmail } from "./helpers";

test.afterAll(() => discoveryDb.$disconnect());
test.afterEach(retireDiscoveryFixtures);
const contact = (page: Page) => page.getByRole("link", { name: "Contact Now", exact: true }).filter({ visible: true });

test("W06: Contact Now keeps the exact listing/service/Backer for signed-in, login and registration", async ({ browser, page }) => {
  const f = await discoveryFixtures();
  const target = `/requests/new?listing=${f.low.listing_id}`;
  const signed = await session(browser, { email: OWNER });
  try {
    await signed.page.goto(`/services/${f.low.listing_id}`);
    await contact(signed.page).click();
    await expect(signed.page).toHaveURL(new RegExp(`listing=${f.low.listing_id}`));
    await expect(signed.page.getByText(`Pet Boarding with ${f.backer.display_name}`, { exact: true })).toBeVisible();
  } finally { await signed.page.context().close(); }
  for (const register of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: register ? 390 : 1440, height: 900 } });
    const guest = await ctx.newPage();
    try {
      await guest.goto(`/services/${f.low.listing_id}`);
      await contact(guest).click();
      await expect(guest).toHaveURL(/\/login\?next=/);
      expect(new URL(guest.url()).searchParams.get("next")).toBe(target);
      if (register) {
        await guest.getByRole("link", { name: "Create an account" }).click();
        expect(new URL(guest.url()).searchParams.get("next")).toBe(target);
        await guest.getByLabel("User name").fill("Discovery Contact Owner");
        await guest.getByLabel("Confirm password").fill(PASSWORD);
      }
      await guest.getByLabel("Email", { exact: true }).fill(register ? uniqueEmail("contact") : OWNER);
      await guest.getByLabel("Password", { exact: true }).fill(PASSWORD);
      await guest.getByRole("button", { name: register ? "Create account" : "Log in", exact: true }).click();
      await expect(guest).toHaveURL(new RegExp(`listing=${f.low.listing_id}`));
      await expect(guest.getByText(`Pet Boarding with ${f.backer.display_name}`, { exact: true })).toBeVisible();
      await expect(guest.getByRole("heading", { name: "When and where do you need the service?" })).toBeVisible();
    } finally { await ctx.close(); }
  }
  await page.goto(`/services/${f.paused.listing_id}`);
  await expect(contact(page)).toHaveCount(0);
  await expect(page.getByText("This listing is not accepting new requests.").first()).toBeVisible();
});

test("W06: paused/closed/invalid target on returning from login never falls back to a general request", async ({ page }) => {
  const f = await discoveryFixtures();
  for (const status of ["Paused", "Closed"]) {
    await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Listed" } });
    await page.context().clearCookies();
    await page.goto(`/services/${f.low.listing_id}`);
    await contact(page).click();
    await expect(page).toHaveURL(/\/login\?next=/);
    await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: status } });
    await page.getByLabel("Email").fill(OWNER);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByRole("heading", { name: status === "Paused" ? "This listing is not accepting requests" : "We could not find that page" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "When and where do you need the service?" })).toHaveCount(0);
  }
  await page.goto("/requests/new?listing=invalid-id");
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
});

test.skip("W07 / AUD-02 Blocked: Hidden before auth return requires Phong's agreed UI/API contract", async () => {
  // Current implementation allows Hidden links and targeted requests. Do not change W3 or shared rules without agreement.
});
