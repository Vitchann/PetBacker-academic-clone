import { expect } from "@playwright/test";
import { test, ownerDb, listedService } from "./owner-fixtures";
import { iso, local, ok, uploadPetPhoto } from "./helpers";

test.afterAll(() => ownerDb.$disconnect());

test("T09: partial general/targeted drafts persist independently, derive recipient and enforce Owner", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Draft Owner" });
  const other = await ownerSession({ register: "Other Draft Owner" });
  const listing = await listedService();
  const general = await ok(owner.api("POST", "/requests", { category: "Pet Boarding", startsAt: iso(300) }));
  const target = await ok(owner.api("POST", "/requests", { category: "Dog Walking", targetListingId: listing.listing_id, backerId: "forged" }));
  expect(general.id).not.toBe(target.id);
  await ok(owner.api("PATCH", `/requests/${general.id}`, { endsAt: iso(302), location: "Hanoi" }));
  await ok(owner.api("PATCH", `/requests/${target.id}`, { notes: "Target only" }));
  expect(await ok(owner.api("GET", `/requests/${general.id}`))).toMatchObject({ target: null, notes: null, location: "Hanoi", startsAt: iso(300), endsAt: iso(302) });
  expect(await ok(owner.api("GET", `/requests/${target.id}`))).toMatchObject({ category: "Dog Walking", notes: "Target only", target: { listingId: listing.listing_id, backerId: listing.backer_id } });
  for (const [id, change] of [[general.id, { targetListingId: listing.listing_id }], [target.id, { targetListingId: null }], [target.id, { category: "Pet Boarding" }]] as const) {
    expect((await owner.api("PATCH", `/requests/${id}`, change)).status).toBe(400);
  }
  expect((await owner.api("POST", "/requests", { category: "Pet Boarding", targetListingId: listing.listing_id })).status).toBe(422);
  for (const method of ["GET", "PATCH", "DELETE"]) expect((await other.api(method, `/requests/${general.id}`, method === "PATCH" ? { notes: "Intruder" } : undefined)).status).toBe(404);
  expect((await other.api("POST", `/requests/${target.id}/submit`)).status).toBe(404);
  await other.page.goto(`/requests/new?draft=${general.id}`);
  await expect(other.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  await owner.page.goto(`/requests/new?draft=${general.id}&listing=${listing.listing_id}`);
  await expect(owner.page.getByText("Pet Boarding", { exact: true }).filter({ visible: true })).toBeVisible();
  await owner.page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(owner.page.getByLabel("Where do you need the service?")).toHaveValue("Hanoi");
  await owner.page.goto(`/requests/new?draft=${target.id}`);
  await expect(owner.page.getByText(/^Dog Walking with /)).toBeVisible();
  expect((await owner.api("POST", `/requests/${general.id}/submit`)).status).toBe(400);
});

test("T09: Make a request starts fresh after Contact Now and never overwrites an earlier draft", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Wizard Intent Owner" });
  const listing = await listedService();
  await page.goto(`/requests/new?listing=${listing.listing_id}`);
  await page.getByLabel("Start", { exact: true }).fill(local(310));
  await page.getByLabel("End", { exact: true }).fill(local(312));
  await page.getByLabel("Where do you need the service?").fill("Ho Chi Minh City");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  const targetId = new URL(page.url()).searchParams.get("draft")!;
  await page.getByRole("button", { name: "Save and exit" }).click();
  await expect(page).toHaveURL(/\/requests$/);
  await page.getByRole("main").getByRole("link", { name: "Make a request", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Which service do you need?" })).toBeVisible();
  await page.getByRole("button", { name: /Pet Boarding/ }).click();
  await expect(page.getByLabel("Start", { exact: true })).toHaveValue("");
  await page.getByLabel("Start", { exact: true }).fill(local(320));
  await page.getByLabel("End", { exact: true }).fill(local(322));
  await page.getByLabel("Where do you need the service?").fill("Hanoi");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  const generalId = new URL(page.url()).searchParams.get("draft")!;
  expect(generalId).not.toBe(targetId);
  expect(await ok(api("GET", `/requests/${generalId}`))).toMatchObject({ target: null, category: "Pet Boarding", location: "Hanoi" });
  expect(await ok(api("GET", `/requests/${targetId}`))).toMatchObject({ target: { listingId: listing.listing_id }, category: "Dog Walking", location: "Ho Chi Minh City" });
  // Starting another general request directly from the active wizard must not
  // retain the previous draft after history.replaceState set its URL.
  await page.getByRole("banner").getByRole("link", { name: "Make a request", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Which service do you need?" })).toBeVisible();
  await page.getByRole("button", { name: /Pet Boarding/ }).click();
  await expect(page.getByLabel("Start", { exact: true })).toHaveValue("");
  expect(await ok(api("GET", `/requests/${generalId}`))).toMatchObject({ location: "Hanoi", target: null });
});

test("T09/AUD-04: single-date PATCH uses stored counterpart and invalid edits roll back", async ({ ownerSession }) => {
  const { api } = await ownerSession({ register: "Partial Date Owner" });
  const pet = await ok(api("POST", "/pets", { name: "Draft Cat", species: "Cat", photos: [await uploadPetPhoto(api)] }));
  const { id } = await ok(api("POST", "/requests", { category: "Pet Boarding", startsAt: iso(330), endsAt: iso(332), petIds: [pet.id], pickupRequired: false }));
  await ok(api("PATCH", `/requests/${id}`, { startsAt: iso(331) }));
  await ok(api("PATCH", `/requests/${id}`, { endsAt: iso(333) }));
  for (const body of [{ startsAt: iso(334) }, { endsAt: iso(331) }, { location: "x".repeat(161) }, { category: "Unknown" }]) expect((await api("PATCH", `/requests/${id}`, body)).status).toBe(400);
  const other = await ownerSession({ register: "Foreign Pet Owner" });
  expect((await other.api("POST", "/requests", { category: "Pet Boarding", petIds: [pet.id] })).status).toBe(403);
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ startsAt: iso(331), endsAt: iso(333), pickupRequired: false, pets: [{ id: pet.id }] });
});
