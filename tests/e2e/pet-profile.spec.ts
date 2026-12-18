import { expect } from "@playwright/test";
import { client, ok, local, PASSWORD } from "./helpers";
import { ownerDb, test, uploadPetPhoto } from "./owner-fixtures";
import { mkdir } from "node:fs/promises";

test.afterAll(() => ownerDb.$disconnect());

test("W09/W10: real photo create/edit survives failure, reload and request pet selection on desktop/mobile", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Pet Profile Owner" });
  const { page, api } = owner;
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pets/new");
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page.getByText("Pet name is required.")).toBeVisible();
    const name = `Mèo ${width}`;
    await page.getByLabel("Pet name").fill(`  ${name}  `);
    await page.getByLabel("Pet type").selectOption("Cat");
    await page.getByLabel("Pet size").selectOption("1-5kg");
    await page.route("**/api/media", async (route) => { await new Promise((resolve) => setTimeout(resolve, 600)); await route.continue(); });
    await page.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
    await expect(page.getByRole("button", { name: "Save pet info" })).toBeDisabled();
    await expect(page.getByText("Wait for photos to finish uploading before saving.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save pet info" })).toBeEnabled();
    let creates = 0;
    const watch = (request: { url(): string; method(): string }) => { if (new URL(request.url()).pathname === "/api/pets" && request.method() === "POST") creates++; };
    page.on("request", watch);
    await page.locator("main form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
    await expect(page).toHaveURL(/\/pets$/);
    page.off("request", watch);
    expect(creates).toBe(1);
    const pets = await ok(api("GET", "/pets"));
    const matches = pets.filter((p: any) => p.name === name);
    expect(matches).toHaveLength(1);
    const pet = matches[0];
    expect(pet).toMatchObject({ species: "Cat", breed: null, weightBand: "1-5kg" });
    expect(pet.photos).toHaveLength(1);
    expect(pet.photos[0]).toMatch(/^\/api\/media\//);
    await page.getByRole("link", { name: new RegExp(name) }).click();
    await expect(page.getByLabel("Pet name")).toHaveValue(name);
    await page.getByRole("button", { name: "Remove photo 1" }).click();
    await page.locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
    await expect(page.getByRole("button", { name: "Save pet info" })).toBeEnabled();
    await page.getByLabel("Pet name").fill(`${name} updated`);
    await page.getByLabel("Pet breed").fill("British Shorthair");
    await page.getByLabel("Pet size").selectOption("5-10kg");
    let saves = 0;
    await page.route(`**/api/pets/${pet.id}`, async (route) => {
      if (route.request().method() === "PUT" && saves++ === 0) return route.fulfill({ status: 503, json: { error: { message: "Pet save failed. Try again." } } });
      await route.continue();
    });
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page.getByText("Pet save failed. Try again.")).toBeVisible();
    await expect(page.getByLabel("Pet name")).toHaveValue(`${name} updated`);
    expect((await ok(api("GET", `/pets/${pet.id}`))).name).toBe(name);
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page).toHaveURL(/\/pets$/);
    await page.reload();
    const updated = await ok(api("GET", `/pets/${pet.id}`));
    expect(updated).toMatchObject({ name: `${name} updated`, breed: "British Shorthair", weightBand: "5-10kg" });
    expect(updated.photos).toHaveLength(1);
    expect(updated.photos[0]).not.toBe(pet.photos[0]);
    await page.getByRole("link", { name: new RegExp(`${name} updated`) }).click();
    await expect(page.getByLabel("Pet name")).toHaveValue(`${name} updated`);
    await page.reload();
    await expect(page.getByLabel("Pet breed")).toHaveValue("British Shorthair");
    await expect(page.getByRole("img", { name: "Photos, photo 1" })).toHaveAttribute("src", updated.photos[0]);
    await page.goto("/requests/new?category=Pet+Boarding");
    await page.getByLabel("Start", { exact: true }).fill(local(20));
    await page.getByLabel("End", { exact: true }).fill(local(22));
    await page.getByLabel("Where do you need the service?").fill("Ho Chi Minh City");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("checkbox", { name: new RegExp(`${name} updated`) })).toBeVisible();
    await expect(page.getByRole("img", { name: `${name} updated`, exact: true })).toHaveAttribute("src", updated.photos[0]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await mkdir(".local/w1-phong-handoff/screenshots", { recursive: true });
    await page.screenshot({ path: `.local/w1-phong-handoff/screenshots/pet-selection-${width}.png`, fullPage: true });
  }
});

test("W09: upload failures and field errors keep valid inputs and allow real retry", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Pet Upload Owner" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/pets/new");
  await page.getByLabel("Pet name").fill("Upload Retry");
  await page.getByLabel("Pet type").selectOption("Rabbit");
  await page.locator('input[type="file"]').setInputFiles({ name: "bad.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await expect(page.getByText("Upload a JPG, PNG or WebP photo.")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "large.png", mimeType: "image/png", buffer: Buffer.alloc(4 * 1024 * 1024 + 1) });
  await expect(page.getByText("Photos can be at most 4 MB.")).toBeVisible();
  await expect(page.getByLabel("Pet name")).toHaveValue("Upload Retry");
  await page.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
  await expect(page.getByRole("button", { name: "Save pet info" })).toBeEnabled();
  let rejected = false;
  await page.route("**/api/pets", async (route) => {
    if (!rejected && route.request().method() === "POST") {
      rejected = true;
      return route.fulfill({ status: 400, json: { error: { message: "Upload the photo again.", fields: { "photos.0": "Upload the photo again." } } } });
    }
    await route.continue();
  });
  await page.getByRole("button", { name: "Save pet info" }).click();
  await expect(page.getByText("Upload the photo again.")).toBeVisible();
  await expect(page.getByLabel("Pet name")).toHaveValue("Upload Retry");
  await page.getByRole("button", { name: "Save pet info" }).click();
  await expect(page).toHaveURL(/\/pets$/);
  const [pet] = await ok(api("GET", "/pets"));
  await page.route("**/api/media/*", (route) => route.abort());
  await page.reload();
  const card = page.getByRole("link", { name: /Upload Retry/ });
  await expect(card.locator("img")).toHaveCount(0);
  await expect(card).toContainText("U");
  expect((await ok(api("GET", `/pets/${pet.id}`))).photos).toHaveLength(1);
});

test("W09: server validates supported fields, rejects phantom fields/foreign photos and preserves the record", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Pet Validation Owner" });
  const other = await ownerSession({ register: "Pet Photo Stranger" });
  const photo = await uploadPetPhoto(owner.api);
  const foreign = await uploadPetPhoto(other.api);
  const valid = { name: "Valid Pet", species: "Cat", breed: "", weightBand: null, photos: [photo] };
  const { id } = await ok(owner.api("POST", "/pets", valid));
  for (const patch of [{ name: "   " }, { species: "Dragon" }, { weightBand: "100kg" }, { breed: "x".repeat(81) }, { photos: [""] }, { photos: [photo, photo] }, { photos: Array(7).fill(photo) }, { sex: "Unknown" }, { birthDate: "2026-02-30" }, { ownerId: "forged" }]) {
    expect((await owner.api("PUT", `/pets/${id}`, { ...valid, ...patch })).status).toBe(400);
    expect((await ok(owner.api("GET", `/pets/${id}`))).name).toBe("Valid Pet");
  }
  expect((await owner.api("PUT", `/pets/${id}`, { ...valid, photos: [foreign] })).status).toBe(403);
  expect((await ok(owner.api("GET", `/pets/${id}`))).photos).toEqual([photo]);
  const optional = await ok(owner.api("POST", "/pets", { name: "Optional Groups Skipped", species: "Bird", photos: [photo] }));
  expect(await ok(owner.api("GET", `/pets/${optional.id}`))).toMatchObject({ breed: null, weightBand: null, photos: [photo] });
});

test("W09: new pets require owner-owned photos while a legacy profile without photos remains editable", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Pet Photo Policy" });
  const photo = await uploadPetPhoto(owner.api);
  const input = { name: "Meo", species: "Cat", photos: [photo] };
  const before = await ownerDb.pet.count();
  for (const photos of [undefined, []]) {
    const result = await owner.api("POST", "/pets", { ...input, photos });
    expect(result.status).toBe(400);
    expect(result.error?.code).toBe("VALIDATION");
    expect(result.error?.fields).toHaveProperty("photos");
  }
  expect(await ownerDb.pet.count()).toBe(before);
  const { id } = await ok(owner.api("POST", "/pets", input));
  await ok(owner.api("PUT", `/pets/${id}`, { ...input, photos: [] }));
  expect((await ok(owner.api("GET", `/pets/${id}`))).photos).toEqual([]);
  const user = await ownerDb.user.findUniqueOrThrow({ where: { email: owner.email } });
  // A real persisted legacy record, never a frontend substitute for missing schema.
  const legacy = await ownerDb.pet.create({ data: { owner_id: user.user_id, name: "Legacy Meo", species: "Cat" } });
  await owner.page.goto(`/pets/${legacy.pet_id}`);
  await expect(owner.page.getByText("Photos can be left empty when editing an existing profile. JPG, PNG or WebP.")).toBeVisible();
  await owner.page.getByLabel("Pet name").fill("Legacy Miu");
  await owner.page.getByRole("button", { name: "Save pet info" }).click();
  await expect(owner.page).toHaveURL(/\/pets$/);
  expect(await ok(owner.api("GET", `/pets/${legacy.pet_id}`))).toMatchObject({ name: "Legacy Miu", photos: [] });
});

test("W09/W10: official Pet fields create Meo, edit Miu and persist in My Pets at 390/768/1440", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Official Pet Fields" });
  const { page, api } = owner;
  await mkdir(".local/w1-pet-integration/screenshots", { recursive: true });
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pets/new");
    await page.getByLabel("Pet name").fill(`Meo ${width}`);
    await page.getByLabel("Pet type").selectOption("Cat");
    await page.getByLabel("Pet breed").fill("Tabby");
    await page.getByLabel("Pet size").selectOption("1-5kg");
    await page.getByLabel("Pet gender").selectOption("Female");
    await page.getByLabel("Pet date of birth").fill("2024-02-29");
    await page.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
    await expect(page.getByRole("button", { name: "Save pet info" })).toBeEnabled();
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page).toHaveURL(/\/pets$/);
    const pet = (await ok(api("GET", "/pets"))).find((p: { name: string }) => p.name === `Meo ${width}`);
    expect(pet).toMatchObject({ sex: "Female", birthdate: "2024-02-29", clinic: null, health: null, behavior: null });
    expect(pet.photos).toHaveLength(1);
    await expect(page.getByRole("link", { name: new RegExp(`Meo ${width}`) })).toContainText("Female");
    await page.goto(`/pets/${pet.id}`);
    await expect(page.getByLabel("Pet gender")).toHaveValue("Female");
    await expect(page.getByLabel("Pet date of birth")).toHaveValue("2024-02-29");
    await page.getByLabel("Pet name").fill(`Miu ${width}`);
    await page.getByLabel("Clinic", { exact: false }).fill(`Owner clinic ${width}`);
    await page.getByLabel("Health notes").fill(`Owner health ${width}`);
    await page.getByLabel("Behavior notes").fill(`Owner behavior ${width}`);
    await page.getByLabel("Pet date of birth").fill(local(1).slice(0, 10));
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page.getByText("Birth date cannot be in the future.")).toBeVisible();
    await expect(page.getByLabel("Health notes")).toHaveValue(`Owner health ${width}`);
    expect((await ok(api("GET", `/pets/${pet.id}`))).name).toBe(`Meo ${width}`);
    await page.getByLabel("Pet date of birth").fill("2000-02-29");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByLabel("Pet date of birth").blur();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `.local/w1-pet-integration/screenshots/pet-fields-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: "Save pet info" }).click();
    await expect(page).toHaveURL(/\/pets$/);
    await page.reload();
    expect(await ok(api("GET", `/pets/${pet.id}`))).toMatchObject({ name: `Miu ${width}`, sex: "Female", birthdate: "2000-02-29", clinic: `Owner clinic ${width}`, health: `Owner health ${width}`, behavior: `Owner behavior ${width}` });
    await page.goto(`/pets/${pet.id}`);
    await expect(page.getByLabel("Pet name")).toHaveValue(`Miu ${width}`);
    await expect(page.getByLabel("Clinic", { exact: false })).toHaveValue(`Owner clinic ${width}`);
    await expect(page.getByLabel("Pet date of birth")).toHaveValue("2000-02-29");
  }
});

test("W09: PUT preserves omitted new fields, clears null/blank and reports invalid fields without losing stored values", async ({ ownerSession }) => {
  const { api } = await ownerSession({ register: "Pet PUT Contract" });
  const base = { name: "PUT Cat", species: "Cat", photos: [await uploadPetPhoto(api)] };
  const fields = { sex: "Female", birthdate: "2024-02-29", clinic: "Vet", health: "Healthy", behavior: "Calm" };
  const { id } = await ok(api("POST", "/pets", { ...base, ...fields }));
  await ok(api("PUT", `/pets/${id}`, { ...base, name: "PUT Miu" }));
  expect(await ok(api("GET", `/pets/${id}`))).toMatchObject({ ...fields, name: "PUT Miu" });
  for (const patch of [{ sex: "Unknown" }, { birthdate: "2023-02-29" }, { birthdate: "2024-04-31" }, { birthdate: "2024-02-29T00:00:00Z" }, { birthdate: local(1).slice(0, 10) }, { clinic: "x".repeat(161) }, { health: "x".repeat(1001) }, { behavior: "x".repeat(1001) }]) {
    const result = await api("PUT", `/pets/${id}`, { ...base, ...patch });
    expect(result.status).toBe(400);
    expect(result.error?.code).toBe("VALIDATION");
    expect(result.error?.fields).toHaveProperty(Object.keys(patch)[0]);
    expect(await ok(api("GET", `/pets/${id}`))).toMatchObject({ ...fields, name: "PUT Miu" });
  }
  await ok(api("PUT", `/pets/${id}`, { ...base, sex: null, birthdate: null, clinic: null, health: null, behavior: null }));
  const cleared = { sex: null, birthdate: null, clinic: null, health: null, behavior: null };
  expect(await ok(api("GET", `/pets/${id}`))).toMatchObject(cleared);
  await ok(api("PUT", `/pets/${id}`, { ...base, ...fields }));
  await ok(api("PUT", `/pets/${id}`, { ...base, sex: " ", birthdate: " ", clinic: "  ", health: "\n", behavior: "  " }));
  expect(await ok(api("GET", `/pets/${id}`))).toMatchObject(cleared);
  const legacy = await ok(api("POST", "/pets", base));
  expect(await ok(api("GET", `/pets/${legacy.id}`))).toMatchObject(cleared);
  const stored = await ownerDb.pet.findUniqueOrThrow({ where: { pet_id: id } });
  expect(stored).toMatchObject(cleared);
});

test("W09: birthdate stays date-only across UTC, Vietnam and a negative browser timezone", async ({ ownerSession, browser }) => {
  const owner = await ownerSession({ register: "Pet Date Only" });
  const { id } = await ok(owner.api("POST", "/pets", { name: "Date Cat", species: "Cat", birthdate: "2024-02-29", photos: [await uploadPetPhoto(owner.api)] }));
  for (const timezoneId of ["UTC", "Asia/Ho_Chi_Minh", "America/Los_Angeles"]) {
    const context = await browser.newContext({ timezoneId });
    try {
      const api = client(context.request);
      await ok(api("POST", "/auth/login", { email: owner.email, password: PASSWORD }));
      const page = await context.newPage();
      await page.goto(`/pets/${id}`);
      await expect(page.getByLabel("Pet date of birth")).toHaveValue("2024-02-29");
      await page.getByLabel("Pet breed").fill(timezoneId);
      await page.getByRole("button", { name: "Save pet info" }).click();
      await expect(page).toHaveURL(/\/pets$/);
      expect((await ok(api("GET", `/pets/${id}`))).birthdate).toBe("2024-02-29");
      expect((await ownerDb.pet.findUniqueOrThrow({ where: { pet_id: id } })).birthdate?.toISOString()).toBe("2024-02-29T00:00:00.000Z");
    } finally { await context.close(); }
  }
});
