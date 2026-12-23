import { expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { test, ownerDb } from "./owner-fixtures";
import { iso, local, ok, uploadPetPhoto, type Client } from "./helpers";
import { discoveryDb, discoveryFixtures, retireDiscoveryFixtures } from "./discovery-fixtures";

test.afterAll(async () => { await ownerDb.$disconnect(); await discoveryDb.$disconnect(); });
test.afterEach(retireDiscoveryFixtures);
const status = (page: Page) => page.getByRole("status", { name: "Draft save status" });
const next = (page: Page) => page.getByRole("button", { name: "Next", exact: true }).click();
async function cat(api: Client, name: string) {
  return ok(api("POST", "/pets", { name, species: "Cat", weightBand: "1-5kg", photos: [await uploadPetPhoto(api)] }));
}
async function evidence(page: Page, name: string) {
  await expect(page.getByText("Inline Cat was added to My Pets", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mkdir(".local/w1-t09-t10/screenshots", { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `.local/w1-t09-t10/screenshots/${name}.png`, fullPage: true });
}

for (const width of [390, 768, 1440]) {
  test(`T10: autosave, multi-pet, inline creation, pickup No and reload at ${width}px`, async ({ ownerSession }) => {
    const { page, api, email } = await ownerSession({ register: `Autosave ${width}` });
    await page.setViewportSize({ width, height: 900 });
    await cat(api, "First Cat");
    await cat(api, "Second Cat");
    await page.goto("/requests/new?category=Pet%20Boarding");
    await next(page);
    await expect(page.getByText("Choose a start date.", { exact: true })).toBeVisible();
    await evidence(page, `dates-validation-${width}`);
    await page.getByLabel("Start", { exact: true }).fill(local(350));
    await expect(status(page)).toHaveText("Saved");
    const id = new URL(page.url()).searchParams.get("draft")!;
    expect(id).toBeTruthy();
    expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ startsAt: iso(350), endsAt: null, pickupRequired: null });
    await page.reload();
    await expect(page.getByLabel("Start", { exact: true })).toHaveValue(local(350));
    await page.getByLabel("End", { exact: true }).fill(local(350));
    await next(page);
    await expect(page.getByText("The end must be after the start.", { exact: true })).toBeVisible();
    await page.getByLabel("End", { exact: true }).fill(local(352));
    await page.getByLabel("Where do you need the service?").fill("District 1, Ho Chi Minh City");
    await expect(page.getByText("Duration: 2 nights", { exact: true })).toBeVisible();
    await next(page);
    await page.getByRole("checkbox", { name: /First Cat/ }).check();
    await page.getByRole("checkbox", { name: /Second Cat/ }).check();
    await expect(status(page)).toHaveText("Saved");
    expect((await ok(api("GET", `/requests/${id}`))).pets).toHaveLength(2);
    await page.getByRole("checkbox", { name: /First Cat/ }).uncheck();
    await page.getByRole("button", { name: "Add a pet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
    await expect(dialog.locator("img")).toHaveCount(1);
    await dialog.getByLabel("Pet name").fill("Inline Cat");
    await dialog.getByLabel("Pet type").selectOption("Cat");
    await dialog.getByLabel("Pet size").selectOption("1-5kg");
    await dialog.getByRole("button", { name: "Add pet", exact: true }).click();
    await expect(page.getByRole("checkbox", { name: /Inline Cat/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Second Cat/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /First Cat/ })).not.toBeChecked();
    await expect(status(page)).toHaveText("Saved");
    await evidence(page, `pets-saved-${width}`);
    await next(page);
    await expect(page.getByRole("heading", { name: "Anything else the sitter will need to know?" })).toBeVisible();
    // Notes are optional, and null pickup still needs an explicit answer.
    await next(page);
    await next(page);
    await expect(page.getByText("Choose whether you need pet pickup.", { exact: true })).toBeVisible();
    await page.getByLabel("No, I will bring my pet").check();
    await expect(status(page)).toHaveText("Saved");
    await next(page);
    await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
    await expect(page.locator("dl")).toContainText("Second Cat");
    await expect(page.locator("dl")).toContainText("Inline Cat");
    await evidence(page, `summary-${width}`);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("draft")).toBe(id);
    const saved = await ok(api("GET", `/requests/${id}`));
    expect(saved).toMatchObject({ pickupRequired: false, notes: null, target: null, startsAt: iso(350), endsAt: iso(352) });
    expect(saved.pets.map((p: { name: string }) => p.name).sort()).toEqual(["Inline Cat", "Second Cat"]);
    expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
  });
}

test("T10/AUD-03: serialize delayed saves, preserve newer input, offline retry and confirmed Save and exit", async ({ ownerSession }) => {
  const { page, api, email } = await ownerSession({ register: "Save Race Owner" });
  const pet = await cat(api, "Race Cat");
  const { id } = await ok(api("POST", "/requests", { category: "Pet Boarding", location: "Hanoi", startsAt: iso(360), endsAt: iso(362), petIds: [pet.id], pickupRequired: false }));
  await page.goto(`/requests/new?draft=${id}`);
  await page.getByRole("button", { name: "Edit notes" }).click();
  let release!: () => void;
  let started!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const received = new Promise<void>((resolve) => { started = resolve; });
  await page.route(`**/api/requests/${id}`, async (route) => {
    if (route.request().method() === "PATCH" && route.request().postDataJSON().notes === "Older snapshot") {
      const response = await route.fetch();
      started();
      await gate;
      await route.fulfill({ response });
    } else await route.continue();
  });
  await page.getByLabel("Additional notes").fill("Older snapshot");
  await received;
  await expect(status(page)).toHaveText("Saving…");
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
  await page.getByLabel("Additional notes").fill("Newest snapshot");
  await evidence(page, "notes-saving-1440");
  release();
  await expect(status(page)).toHaveText("Saved");
  await expect(page.getByLabel("Additional notes")).toHaveValue("Newest snapshot");
  expect((await ok(api("GET", `/requests/${id}`))).notes).toBe("Newest snapshot");
  await page.context().setOffline(true);
  await page.getByLabel("Additional notes").fill("Keep this offline input");
  await expect(page.getByRole("button", { name: "Retry save" })).toBeVisible();
  await page.getByRole("button", { name: "Save and exit" }).click();
  await expect(status(page)).toHaveText("Changes could not be saved.");
  await expect(page).toHaveURL(new RegExp(`draft=${id}`));
  await expect(page.getByLabel("Additional notes")).toHaveValue("Keep this offline input");
  await evidence(page, "notes-offline-1440");
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Retry save" }).click();
  await expect(status(page)).toHaveText("Saved");
  // Exit must also flush text entered less than the debounce interval ago.
  let exitRelease!: () => void;
  const exitGate = new Promise<void>((resolve) => { exitRelease = resolve; });
  await page.route(`**/api/requests/${id}`, async (route) => {
    if (route.request().method() === "PATCH" && route.request().postDataJSON().notes === "Save and exit latest") {
      const response = await route.fetch();
      await exitGate;
      await route.fulfill({ response });
    } else await route.continue();
  });
  await page.getByLabel("Additional notes").fill("Save and exit latest");
  await page.getByRole("button", { name: "Save and exit" }).click();
  await expect(page.getByLabel("Additional notes")).toBeDisabled();
  exitRelease();
  await expect(page).toHaveURL(/\/requests$/);
  await page.goto(`/requests/new?draft=${id}`);
  await expect(page.getByText("Save and exit latest", { exact: true })).toBeVisible();
  expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
});

test("T10: retry a failed follow-up read on the confirmed draft, clear fields and reject late saves after Submit", async ({ ownerSession }) => {
  const { page, api, email } = await ownerSession({ register: "Read Retry Owner" });
  const pet = await cat(api, "Retry Cat");
  let failed = false;
  await page.route("**/api/requests/*", async (route) => {
    if (!failed && route.request().method() === "GET") { failed = true; await route.abort("failed"); }
    else await route.continue();
  });
  await page.goto("/requests/new?category=Pet%20Boarding");
  await page.getByLabel("Start", { exact: true }).fill(local(370));
  await expect(page.getByRole("button", { name: "Retry save" })).toBeVisible();
  const id = new URL(page.url()).searchParams.get("draft")!;
  await page.getByRole("button", { name: "Retry save" }).click();
  await expect(status(page)).toHaveText("Saved");
  expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
  const body = { startsAt: iso(370), endsAt: iso(372), location: "Hanoi", petIds: [pet.id, pet.id], pickupRequired: false };
  await ok(api("PATCH", `/requests/${id}`, body));
  expect(await ownerDb.requestPet.count({ where: { request_id: id } })).toBe(1);
  await ok(api("PATCH", `/requests/${id}`, { startsAt: null, endsAt: null, location: "", pickupRequired: null }));
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ startsAt: null, endsAt: null, location: "", pickupRequired: null, pets: [{ id: pet.id }] });
  expect((await api("POST", `/requests/${id}/submit`)).status).toBe(400);
  await ok(api("PATCH", `/requests/${id}`, body));
  await ok(api("POST", `/requests/${id}/submit`));
  expect((await api("PATCH", `/requests/${id}`, { notes: "Late draft response", pickupRequired: null })).status).toBe(409);
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ status: "Submitted", notes: null, pickupRequired: false });
});

test("T10/BR-03: targeted summary compares species, weight and listing capacity", async ({ ownerSession }) => {
  const f = await discoveryFixtures();
  const { page, api } = await ownerSession({ register: "Target Policy Owner" });
  const pets = [await cat(api, "Policy Cat 1"), await cat(api, "Policy Cat 2")];
  for (const [name, species] of [["Small Dog", "Dog"], ["Policy Bird", "Bird"]]) pets.push(await ok(api("POST", "/pets", { name, species, weightBand: "1-5kg", photos: [await uploadPetPhoto(api)] })));
  const { id } = await ok(api("POST", "/requests", { category: "Pet Boarding", targetListingId: f.low.listing_id, location: f.city, startsAt: iso(380), endsAt: iso(382), petIds: pets.map((p) => p.id), pickupRequired: false }));
  await page.goto(`/requests/new?draft=${id}`);
  await expect(page.getByText(/Small Dog is outside the pets this listing accepts/)).toBeVisible();
  await expect(page.getByText(/Policy Bird is outside the pets this listing accepts/)).toBeVisible();
  await expect(page.getByText(/This listing takes up to 3 at a time/)).toBeVisible();
  await expect(page.getByText(/Policy Cat 1 is outside/)).toHaveCount(0);
  await expect(page.getByText("All Backers can see this request. Backers with a listing matching your service, city and pets can quote. You pay nothing until you book.", { exact: true })).toBeVisible();
  await evidence(page, "target-policy-1440");
});
