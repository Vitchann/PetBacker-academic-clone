import { expect } from "@playwright/test";
import { test } from "./owner-fixtures";
import { local, iso, ok } from "./helpers";

test("T11 regression: streamed wizard waits for hydration and retains the first entered date", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Hydration Request Owner" });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/_next/static/**/*.js", async (route) => { await gate; await route.continue(); });
  try {
    await page.goto("/requests/new?category=Pet%20Boarding", { waitUntil: "commit" });
    await expect(page.getByLabel("Start", { exact: true })).toBeDisabled();
    await expect(page.locator('form button[type="submit"]').first()).toBeDisabled();
  } finally { release(); }
  await page.getByLabel("Start", { exact: true }).fill(local(420));
  await page.getByLabel("End", { exact: true }).fill(local(422));
  await page.getByLabel("Where do you need the service?").fill("Ho Chi Minh City");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  const id = new URL(page.url()).searchParams.get("draft")!;
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ startsAt: iso(420), endsAt: iso(422), location: "Ho Chi Minh City" });
});
