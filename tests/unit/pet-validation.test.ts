import { describe, expect, it } from "vitest";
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
  it.each(["sex", "birthdate", "clinic", "health", "behavior", "birthDate", "clinicNotes", "healthNotes", "behaviorNotes", "ownerId", "owner_id", "archived_at"])("rejects schema-blocked/unknown/privileged %s instead of falsely confirming persistence", (field) => {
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
