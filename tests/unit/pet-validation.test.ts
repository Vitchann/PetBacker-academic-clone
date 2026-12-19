import { afterEach, describe, expect, it, vi } from "vitest";
import { createPetSchema, petSchema } from "../../src/backend/schemas";

const pet = { name: "Mochi", species: "Cat" };

describe("supported Pet API contract", () => {
  it("trims real fields and permits omitted optional data", () => {
    expect(petSchema.parse({ name: "  Mèo  ", species: "Cat", breed: "   " })).toEqual({ name: "Mèo", species: "Cat", breed: null, weightBand: null, photos: [] });
  });
  it("accepts the current field limits and all supported photo slots", () => {
    expect(petSchema.safeParse({ ...pet, name: "a".repeat(80), breed: "b".repeat(80), weightBand: "40kg+", photos: Array.from({ length: 6 }, (_, n) => `/api/media/${n}`) }).success).toBe(true);
  });
  it.each([
    { name: "" }, { name: "   " }, { name: "a".repeat(81) }, { breed: "b".repeat(81) },
    { species: "Dragon" }, { species: null }, { weightBand: "100kg" }, { weightBand: 5 },
    { photos: [""] }, { photos: ["x".repeat(256)] }, { photos: ["same", "same"] },
    { photos: Array.from({ length: 7 }, (_, n) => `photo-${n}`) },
  ])("rejects invalid existing fields: %j", (patch) => {
    expect(petSchema.safeParse({ ...pet, ...patch }).success).toBe(false);
  });
  it.each(["birthDate", "clinicNotes", "healthNotes", "behaviorNotes", "ownerId", "owner_id", "archived_at"])("rejects unknown/privileged %s instead of silently discarding it", (field) => {
    expect(petSchema.safeParse({ ...pet, [field]: "unimplemented" }).success).toBe(false);
  });
  it.each([undefined, []])("requires photos for POST, including omitted photos: %j", (photos) => {
    const result = createPetSchema.safeParse({ ...pet, photos });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((i) => i.path[0] === "photos")).toBe(true);
  });
  it("accepts a new profile with one photo and no optional groups", () => {
    expect(createPetSchema.parse({ ...pet, photos: ["/api/media/photo"] })).toMatchObject({ breed: null, weightBand: null });
  });
});

describe("official nullable Owner Pet profile", () => {
  afterEach(() => vi.useRealTimers());

  it("keeps omitted PUT keys undefined and distinguishes null/blank as an explicit clear", () => {
    const omitted = petSchema.parse(pet);
    const empty = petSchema.parse({ ...pet, sex: null, birthdate: null, clinic: "  ", health: null, behavior: "\n" });
    for (const key of ["sex", "birthdate", "clinic", "health", "behavior"] as const) {
      expect(Object.hasOwn(omitted, key)).toBe(false);
      expect(empty[key]).toBeNull();
    }
  });
  it("trims optional text and accepts the exact field limits", () => {
    expect(petSchema.parse({ ...pet, sex: " Female ", birthdate: "2024-02-29", clinic: " Vet ", health: " Well ", behavior: " Calm " }))
      .toMatchObject({ sex: "Female", birthdate: "2024-02-29", clinic: "Vet", health: "Well", behavior: "Calm" });
    expect(petSchema.safeParse({ ...pet, sex: "Male", clinic: "c".repeat(160), health: "h".repeat(1000), behavior: "b".repeat(1000) }).success).toBe(true);
  });
  it.each([
    { sex: "Unknown" }, { sex: false }, { birthdate: 20240229 }, { birthdate: "0000-02-29" },
    { birthdate: "2023-02-29" }, { birthdate: "1900-02-29" }, { birthdate: "2024-04-31" },
    { birthdate: "2024-2-9" }, { birthdate: "2024-02-29T00:00:00Z" },
    { clinic: "c".repeat(161) }, { health: "h".repeat(1001) }, { behavior: "b".repeat(1001) },
    { clinic: [] }, { health: {} }, { behavior: false },
  ])("rejects invalid new fields with the exact field path: %j", (patch) => {
    const result = petSchema.safeParse({ ...pet, ...patch });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path[0]).toBe(Object.keys(patch)[0]);
  });
  it("uses the Vietnam calendar day, evaluated at validation time across midnight/year boundary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T16:59:59Z"));
    expect(petSchema.safeParse({ ...pet, birthdate: "2027-01-01" }).success).toBe(false);
    vi.setSystemTime(new Date("2026-12-31T17:00:00Z"));
    expect(petSchema.safeParse({ ...pet, birthdate: "2027-01-01" }).success).toBe(true);
    expect(petSchema.safeParse({ ...pet, birthdate: "2027-01-02" }).success).toBe(false);
    expect(petSchema.safeParse({ ...pet, birthdate: "2000-02-29" }).success).toBe(true);
  });
});
