import { expect } from "@playwright/test";
import { BACKER, iso, ok, paidBooking } from "./helpers";
import { ownerDb, test, uploadPetPhoto } from "./owner-fixtures";

test.afterAll(() => ownerDb.$disconnect());

test("W11: pet read/update/delete, media and request selection are scoped to the authenticated owner", async ({ ownerSession, browser }) => {
  const owner = await ownerSession({ register: "Pet Private Owner" });
  const other = await ownerSession({ register: "Pet Other Owner" });
  const photo = await uploadPetPhoto(owner.api);
  const input = { name: "Private Pet", species: "Cat", photos: [photo], sex: "Female", birthdate: "2024-02-29", clinic: "Owner-only clinic", health: "Owner-only health", behavior: "Owner-only behavior" };
  const { id } = await ok(owner.api("POST", "/pets", input));
  const ownerRow = await ownerDb.user.findUniqueOrThrow({ where: { email: owner.email } });
  expect((await ownerDb.pet.findUniqueOrThrow({ where: { pet_id: id } })).owner_id).toBe(ownerRow.user_id);
  for (const [method, body] of [["GET", undefined], ["PUT", { ...input, name: "Stolen" }], ["DELETE", undefined]] as const) {
    expect((await other.api(method, `/pets/${id}`, body)).status).toBe(404);
  }
  expect(await ok(other.api("GET", "/pets"))).toEqual([]);
  expect((await ok(owner.api("GET", `/pets/${id}`))).name).toBe(input.name);
  expect(await ok(owner.api("GET", `/pets/${id}`))).toMatchObject(input);
  expect((await other.api("POST", "/requests", { category: "Pet Boarding", petIds: [id] })).status).toBe(403);
  const draft = await ok(other.api("POST", "/requests", { category: "Pet Boarding" }));
  expect((await other.api("PATCH", `/requests/${draft.id}`, { petIds: [id] })).status).toBe(403);
  expect((await ok(other.api("GET", `/requests/${draft.id}`))).pets).toEqual([]);
  await other.page.goto(`/pets/${id}`);
  await expect(other.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  expect((await other.api.request.get(photo)).status()).toBe(404);
  expect((await owner.api.request.get(photo)).status()).toBe(200);
  const guest = await browser.newContext();
  try {
    expect((await guest.request.get(photo)).status()).toBe(404);
    const page = await guest.newPage();
    await page.goto(`/pets/${id}`);
    await expect(page).toHaveURL(/\/login\?next=/);
  } finally { await guest.close(); }
  expect((await owner.api("GET", "/pets/not-a-uuid")).status).toBe(404);
  expect((await owner.api("POST", "/pets", { ...input, owner_id: ownerRow.user_id })).status).toBe(400);
});

test("W12: unused pet deletion requires confirmation and permanently removes only that pet", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Unused Pet Owner" });
  const photos = [await uploadPetPhoto(api)];
  const { id } = await ok(api("POST", "/pets", { name: "Unused Pet", species: "Cat", photos }));
  const kept = await ok(api("POST", "/pets", { name: "Kept Pet", species: "Dog", photos }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/pets/${id}`);
  await page.getByRole("button", { name: "Delete pet", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Keep pet" }).click();
  expect((await api("GET", `/pets/${id}`)).status).toBe(200);
  await page.getByRole("button", { name: "Delete pet", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete pet", exact: true }).click();
  await expect(page).toHaveURL(/\/pets$/);
  expect(await ownerDb.pet.findUnique({ where: { pet_id: id } })).toBeNull();
  expect((await api("GET", `/pets/${id}`)).status).toBe(404);
  expect((await api("DELETE", `/pets/${id}`)).status).toBe(404);
  expect((await ok(api("GET", `/pets/${kept.id}`))).name).toBe("Kept Pet");
});

test("W12: draft deletion/deselection changes only links and blocks Submit until an active pet is selected", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Draft Pet Owner" });
  const photos = [await uploadPetPhoto(api)];
  const a = await ok(api("POST", "/pets", { name: "Draft Pet A", species: "Cat", photos }));
  const b = await ok(api("POST", "/pets", { name: "Draft Pet B", species: "Dog", photos }));
  const draft = await ok(api("POST", "/requests", { category: "Pet Boarding", startsAt: iso(70), endsAt: iso(72), location: "Ho Chi Minh City", pickupRequired: false, petIds: [a.id, b.id] }));
  await ok(api("DELETE", `/pets/${a.id}`));
  expect((await ok(api("GET", `/requests/${draft.id}`))).pets.map((p: any) => p.id)).toEqual([b.id]);
  expect((await ok(api("GET", `/pets/${b.id}`))).name).toBe("Draft Pet B");
  await ok(api("PATCH", `/requests/${draft.id}`, { petIds: [] }));
  expect((await api("GET", `/pets/${b.id}`)).status).toBe(200);
  expect((await api("POST", `/requests/${draft.id}/submit`)).status).toBe(400);
  expect((await ok(api("GET", `/requests/${draft.id}`))).status).toBe("Draft");
  expect((await api("PATCH", `/requests/${draft.id}`, { petIds: [a.id] })).status).toBe(403);
  await page.goto(`/requests/new?draft=${draft.id}`);
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Draft Pet A/ })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: /Draft Pet B/ })).not.toBeChecked();
  await ok(api("PATCH", `/requests/${draft.id}`, { petIds: [b.id] }));
  await ok(api("DELETE", `/pets/${b.id}`));
  const failure = await api("POST", `/requests/${draft.id}/submit`);
  expect(failure.status).toBe(400);
  expect(failure.error?.fields).toHaveProperty("petIds");
});

test("W12: deleting a pet used by a submitted request/booking archives it and keeps history and media", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "History Pet Owner" });
  const backer = await ownerSession({ email: BACKER });
  const photo = await uploadPetPhoto(owner.api);
  const privateFields = { sex: "Female", birthdate: "2024-02-29", clinic: "HISTORY_PRIVATE_CLINIC", health: "HISTORY_PRIVATE_HEALTH", behavior: "HISTORY_PRIVATE_BEHAVIOR" };
  const assertPrivate = (value: unknown) => {
    for (const secret of [privateFields.clinic, privateFields.health, privateFields.behavior]) expect(JSON.stringify(value)).not.toContain(secret);
  };
  const { id } = await ok(owner.api("POST", "/pets", { name: "Historical Cat", species: "Cat", weightBand: "1-5kg", photos: [photo], ...privateFields }));
  const request = await ok(owner.api("POST", "/requests", { category: "Pet Boarding", startsAt: iso(170), endsAt: iso(172), location: "Ho Chi Minh City", pickupRequired: false, petIds: [id] }));
  await ok(owner.api("POST", `/requests/${request.id}/submit`));
  assertPrivate(await ok(backer.api("GET", `/jobs/${request.id}`)));
  assertPrivate(await (await backer.api.request.get(`/jobs/${request.id}`)).text());
  const draft = await ok(owner.api("POST", "/requests", { category: "Pet Boarding", petIds: [id] }));
  expect(await ok(owner.api("DELETE", `/pets/${id}`))).toEqual({ archived: true });
  expect((await ownerDb.pet.findUniqueOrThrow({ where: { pet_id: id } })).archived_at).not.toBeNull();
  expect(await ownerDb.pet.findUniqueOrThrow({ where: { pet_id: id } })).toMatchObject({ ...privateFields, birthdate: new Date("2024-02-29T00:00:00Z") });
  expect((await owner.api("GET", `/pets/${id}`)).status).toBe(404);
  expect((await owner.api("PUT", `/pets/${id}`, { name: "Revived", species: "Cat" })).status).toBe(404);
  expect((await ok(owner.api("GET", "/pets"))).some((p: any) => p.id === id)).toBe(false);
  expect((await ok(owner.api("GET", `/requests/${request.id}`))).pets[0]).toMatchObject({ id, name: "Historical Cat", photos: [photo] });
  assertPrivate(await ok(owner.api("GET", `/requests/${request.id}`)));
  expect((await ok(owner.api("GET", `/requests/${draft.id}`))).pets).toEqual([]);
  expect((await owner.api.request.get(photo)).status()).toBe(200);
  await owner.page.goto(`/requests/${request.id}`);
  await expect(owner.page.getByText("Historical Cat", { exact: true })).toBeVisible();

  const booking = await paidBooking(owner.api, backer.api);
  const before = await ok(owner.api("GET", `/bookings/${booking.bookingId}`));
  const bookedPet = before.pets[0];
  await ok(owner.api("PUT", `/pets/${bookedPet.id}`, { name: bookedPet.name, species: bookedPet.species, breed: bookedPet.breed, weightBand: bookedPet.weightBand, photos: bookedPet.photos, ...privateFields }));
  assertPrivate(await ok(backer.api("GET", `/bookings/${booking.bookingId}`)));
  assertPrivate(await (await backer.api.request.get(`/bookings/${booking.bookingId}`)).text());
  expect(await ok(owner.api("DELETE", `/pets/${bookedPet.id}`))).toEqual({ archived: true });
  const after = await ok(owner.api("GET", `/bookings/${booking.bookingId}`));
  expect(after.status).toBe(before.status);
  expect(after.pets).toEqual(before.pets);
  expect(await ownerDb.requestPet.count({ where: { request_id: booking.requestId, pet_id: bookedPet.id } })).toBe(1);
  expect((await owner.api("DELETE", `/pets/${bookedPet.id}`)).status).toBe(404);
  await ok(backer.api("POST", `/bookings/${booking.bookingId}/complete`));
  await ok(owner.api("POST", `/bookings/${booking.bookingId}/close`, { rating: 5, comment: "History remains after archiving the pet." }));
  const closed = await ok(owner.api("GET", `/bookings/${booking.bookingId}`));
  expect(closed.status).toBe("Closed");
  expect(closed.pets).toEqual(before.pets);
});
