import { expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { iso, ok, uploadPetPhoto, type Client } from "./helpers";

export async function ownerDraft(api: Client, targetListingId?: string) {
  const pets = [];
  for (const name of ["Summary Cat One", "Summary Cat Two"]) {
    pets.push(await ok(api("POST", "/pets", { name, species: "Cat", weightBand: "1-5kg", photos: [await uploadPetPhoto(api)] })));
  }
  const body = { category: "Pet Boarding", targetListingId, location: "District 1, Ho Chi Minh City", startsAt: iso(400), endsAt: iso(402), petIds: [pets[0].id], notes: "Original notes", pickupRequired: false };
  const { id } = await ok(api("POST", "/requests", body));
  return { id: id as string, pets, body };
}

export async function requestEvidence(page: Page, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mkdir(".local/w1-t11-t13/screenshots", { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `.local/w1-t11-t13/screenshots/${name}.png`, fullPage: true });
}
