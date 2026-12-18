import { describe, expect, it } from "vitest";
import { petSchema } from "../../src/backend/schemas";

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
  it.each(["sex", "birthDate", "clinicNotes", "healthNotes", "behaviorNotes", "ownerId", "owner_id", "archived_at"])("rejects unsupported/privileged %s instead of silently discarding it", (field) => {
    expect(petSchema.safeParse({ ...pet, [field]: "unimplemented" }).success).toBe(false);
  });
});
