import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("../../src/backend/db", () => ({ db: {}, tx: vi.fn() }));
vi.mock("../../src/backend/media", () => ({ assertUsableRefs: vi.fn() }));
import { ownerPetDto, petDto } from "../../src/backend/services/pets";

it("shared petDto used by Jobs/Booking whitelists fields and excludes Owner-only clinical notes", () => {
  const row = {
    pet_id: "pet", owner_id: "private-owner", name: "Miu", species: "Cat", breed: null, weight_band: null,
    sex: "Female", birthdate: new Date("2020-02-29"), clinic: "Private clinic", health: "Private health", behavior: "Private behavior",
    media: [{ object_ref: "/api/media/photo" }],
  };
  expect(petDto(row)).toEqual({ id: "pet", name: "Miu", species: "Cat", breed: null, weightBand: null, photos: ["/api/media/photo"] });
  expect(ownerPetDto(row)).toMatchObject({ sex: "Female", birthdate: "2020-02-29", clinic: "Private clinic", health: "Private health", behavior: "Private behavior" });
});
