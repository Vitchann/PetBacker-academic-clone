import { expect, test, type Browser, type Page } from "@playwright/test";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";
import { BACKER, iso, local, ok, OWNER, PASSWORD, session, uniqueEmail, uploadPetPhoto } from "./helpers";
import { mkdir } from "node:fs/promises";

test.afterAll(() => discoveryDb.$disconnect());
test.afterEach(retireDiscoveryFixtures);
const contact = (page: Page) => page.getByRole("link", { name: "Contact Now", exact: true }).filter({ visible: true });

async function hiddenOwner(browser: Browser) {
  const owner = await session(browser, { register: "Hidden Contract Owner" });
  try {
    const pet = await ok(owner.api("POST", "/pets", { name: "Hidden Test Cat", species: "Cat", weightBand: "1-5kg", photos: [await uploadPetPhoto(owner.api)] }));
    return { ...owner, pet };
  } catch (error) { await owner.page.context().close(); throw error; }
}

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
  await expect(page.getByText("This listing is not accepting new requests.", { exact: true }).filter({ visible: true })).toBeVisible();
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

test("W07: Hidden old links and auth return are read-only at 390/768/1440; own preview never contacts", async ({ page, browser }) => {
  const f = await discoveryFixtures();
  await page.goto(`/services/${f.low.listing_id}`);
  await contact(page).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Hidden" } });
  await page.getByLabel("Email").fill(OWNER);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("This listing is not accepting new requests.", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Find another Backer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "When and where do you need the service?" })).toHaveCount(0);
  await mkdir(".local/w1-phong-handoff/screenshots", { recursive: true });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/services/${f.low.listing_id}`);
    await expect(page.getByRole("heading", { name: f.low.title })).toBeVisible();
    await expect(contact(page)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Find another Backer" }).filter({ visible: true })).toBeVisible();
    const title = page.getByRole("heading", { name: f.low.title });
    // Center the heading clear of the existing fixed mobile navigation.
    await title.evaluate((heading) => heading.scrollIntoView({ block: "center", behavior: "instant" }));
    expect(await title.evaluate((heading) => {
      const box = heading.getBoundingClientRect();
      return heading.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `.local/w1-phong-handoff/screenshots/hidden-${width}.png`, fullPage: true });
  }
  const backer = await session(browser, { email: BACKER });
  try {
    const listing = await discoveryDb.serviceListing.findFirstOrThrow({ where: { backer: { user: { email: BACKER } }, display_status: "Listed" } });
    await backer.page.goto(`/services/${listing.listing_id}`);
    await expect(contact(backer.page)).toHaveCount(0);
    await expect(backer.page.getByRole("link", { name: "Manage your listing" }).filter({ visible: true })).toBeVisible();
  } finally { await backer.page.context().close(); }
});

test("W07: POST, stored-target PATCH and Submit reject Hidden without writes or conversations; general Jobs survive", async ({ browser }) => {
  const f = await discoveryFixtures();
  const owner = await hiddenOwner(browser);
  try {
    const pet = owner.pet;
    const body = { category: "Pet Boarding", location: f.city, startsAt: iso(240), endsAt: iso(242), petIds: [pet.id], pickupRequired: false, targetListingId: f.low.listing_id };
    const draft = await ok(owner.api("POST", "/requests", body));
    const sent = await ok(owner.api("POST", "/requests", body));
    await ok(owner.api("POST", `/requests/${sent.id}/submit`));
    await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Hidden" } });
    const before = await discoveryDb.serviceRequest.count();
    for (const result of [
      await owner.api("POST", "/requests", body),
      await owner.api("PATCH", `/requests/${draft.id}`, { notes: "Forbidden change", targetListingId: null }),
      await owner.api("PATCH", `/requests/${draft.id}`, { targetListingId: f.high.listing_id }),
      await owner.api("POST", `/requests/${draft.id}/submit`),
    ]) {
      expect(result.status).toBe(422);
      expect(result.error?.code).toBe("RULE");
    }
    expect(await discoveryDb.serviceRequest.count()).toBe(before);
    expect(await discoveryDb.serviceRequest.findUniqueOrThrow({ where: { request_id: draft.id } })).toMatchObject({ status: "Draft", target_listing_id: f.low.listing_id, notes: null });
    expect(await discoveryDb.conversation.count({ where: { request_id: draft.id } })).toBe(0);
    expect(await discoveryDb.serviceRequest.findUniqueOrThrow({ where: { request_id: sent.id } })).toMatchObject({ status: "Submitted", target_listing_id: f.low.listing_id });
    await owner.page.goto(`/requests/new?draft=${draft.id}`);
    await expect(owner.page.getByText("This listing is not accepting new requests.", { exact: true })).toBeVisible();
    await expect(owner.page.getByRole("button", { name: "Submit request" })).toHaveCount(0);
    // The selected Backer can still see targeted work submitted before Hide.
    const seeded = await discoveryDb.user.findUniqueOrThrow({ where: { email: BACKER }, include: { credential: true } });
    await discoveryDb.authCredential.create({ data: { auth_ref: f.backer.auth_ref, password_hash: seeded.credential!.password_hash } });
    const fixtureBacker = await session(browser, { email: f.backer.email });
    try {
      expect((await ok(fixtureBacker.api("GET", `/jobs/${sent.id}`))).directed).toBe(true);
      // Retire the fixture's other Listed services to prove Hidden alone can receive general jobs.
      await discoveryDb.serviceListing.updateMany({ where: { backer_id: f.backer.user_id, display_status: "Listed" }, data: { display_status: "Paused" } });
      const general = await ok(owner.api("POST", "/requests", { ...body, targetListingId: null }));
      await ok(owner.api("POST", `/requests/${general.id}/submit`));
      const job = await ok(fixtureBacker.api("GET", `/jobs/${general.id}`));
      expect(job.directed).toBe(false);
      expect(job.listings.map((l: { id: string }) => l.id)).toContain(f.low.listing_id);
    } finally { await fixtureBacker.page.context().close(); }
    await ok(owner.api("DELETE", `/requests/${draft.id}`));
  } finally {
    await owner.page.context().close();
  }
});

test("W07: an already open wizard stops POST/PATCH/Submit after Hide and offers another Backer", async ({ browser }) => {
  const f = await discoveryFixtures();
  const owner = await hiddenOwner(browser);
  try {
    const pet = owner.pet;
    const body = { category: "Pet Boarding", targetListingId: f.low.listing_id, location: f.city, startsAt: iso(245), endsAt: iso(247), petIds: [pet.id], pickupRequired: false };
    for (const operation of ["POST", "PATCH", "Submit"]) {
      await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Listed" } });
      const draft = operation === "POST" ? null : await ok(owner.api("POST", "/requests", body));
      await owner.page.goto(draft ? `/requests/new?draft=${draft.id}` : `/requests/new?listing=${f.low.listing_id}`);
      if (operation === "POST") {
        await owner.page.getByLabel("Start", { exact: true }).fill(local(245));
        await owner.page.getByLabel("End", { exact: true }).fill(local(247));
        await owner.page.getByLabel("Where do you need the service?").fill(f.city);
      } else if (operation === "PATCH") {
        await owner.page.getByRole("button", { name: "Edit notes", exact: true }).click();
        await owner.page.getByLabel("Additional notes").fill("Do not save after Hide");
      } else {
        await expect(owner.page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
      }
      await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Hidden" } });
      await owner.page.getByRole("button", { name: operation === "Submit" ? "Submit" : "Next", exact: true }).click();
      await expect(owner.page.getByText("This listing is not accepting new requests.", { exact: true })).toBeVisible();
      await expect(owner.page.getByRole("link", { name: "Find another Backer" })).toBeVisible();
      await expect(owner.page.getByRole("button", { name: "Submit", exact: true })).toHaveCount(0);
      if (draft) expect(await discoveryDb.serviceRequest.findUniqueOrThrow({ where: { request_id: draft.id } })).toMatchObject({ status: "Draft", target_listing_id: f.low.listing_id, notes: null });
    }
  } finally { await owner.page.context().close(); }
});

test("W07: concurrent Hide commits before POST/PATCH/Submit recheck the locked listing", async ({ browser }) => {
  const f = await discoveryFixtures();
  const owner = await hiddenOwner(browser);
  try {
    const pet = owner.pet;
    const body = { category: "Pet Boarding", targetListingId: f.low.listing_id, location: f.city, startsAt: iso(250), endsAt: iso(252), petIds: [pet.id], pickupRequired: false };
    for (const action of ["POST", "PATCH", "Submit"]) {
      await discoveryDb.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Listed" } });
      const draft = action === "POST" ? null : await ok(owner.api("POST", "/requests", body));
      const requestsBefore = await discoveryDb.serviceRequest.count();
      let release!: () => void;
      let locked!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      const ready = new Promise<void>((resolve) => { locked = resolve; });
      const hide = discoveryDb.$transaction(async (t) => {
        await t.serviceListing.update({ where: { listing_id: f.low.listing_id }, data: { display_status: "Hidden" } });
        locked();
        await gate;
      }, { timeout: 15000 });
      await ready;
      const write = action === "POST" ? owner.api("POST", "/requests", body)
        : action === "PATCH" ? owner.api("PATCH", `/requests/${draft!.id}`, { notes: "Race" })
          : owner.api("POST", `/requests/${draft!.id}/submit`);
      try {
        await expect.poll(async () => {
          const waiting = await discoveryDb.$queryRaw<{ count: bigint }[]>`SELECT count(*) FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%ServiceListing%' AND query LIKE '%FOR UPDATE%'`;
          return Number(waiting[0].count);
        }, { timeout: 8000 }).toBeGreaterThan(0);
      } finally { release(); await hide; }
      expect((await write).status).toBe(422);
      expect(await discoveryDb.serviceRequest.count()).toBe(requestsBefore);
      if (draft) {
        expect(await discoveryDb.serviceRequest.findUniqueOrThrow({ where: { request_id: draft.id } })).toMatchObject({ status: "Draft", target_listing_id: f.low.listing_id, notes: null });
        expect(await discoveryDb.conversation.count({ where: { request_id: draft.id } })).toBe(0);
      }
    }
  } finally { await owner.page.context().close(); }
});
