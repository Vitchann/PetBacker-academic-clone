import { describe, expect, it } from "vitest";
import { requestDraftSchema } from "@/backend/schemas";
import { draftDateProblems, requestProblems } from "@/shared/request-rules";

const now = new Date("2026-12-18T12:00:00+07:00");
const start = new Date("2027-01-01T09:00:00+07:00");
const end = new Date("2027-01-03T09:00:00+07:00");

describe("UC-10 incomplete drafts", () => {
  it.each([[null, null], [start, null], [null, end], [start, end]])("allows partial dates %s / %s", (a, b) => {
    expect(draftDateProblems(a, b, now)).toEqual({});
  });
  it("rejects reversed, equal and past dates even in drafts", () => {
    expect(draftDateProblems(end, start, now)).toHaveProperty("endsAt");
    expect(draftDateProblems(start, start, now)).toHaveProperty("endsAt");
    expect(draftDateProblems(new Date("2026-12-16"), null, now)).toHaveProperty("startsAt");
    expect(draftDateProblems(null, new Date("2026-12-17"), now)).toHaveProperty("endsAt");
  });
  it("keeps Submit validation complete and pickup No distinct from unanswered", () => {
    const d = { startsAt: start, endsAt: end, location: "Hanoi", petIds: ["pet"], pickupRequired: false };
    expect(requestProblems(d, now)).toBeNull();
    expect(requestProblems({ ...d, pickupRequired: null }, now)?.step).toBe("pickup");
    expect(requestProblems({ ...d, endsAt: null }, now)?.fields).toHaveProperty("endsAt");
  });
  it("validates service, location length and types without requiring a complete draft", () => {
    expect(requestDraftSchema.safeParse({ category: "Pet Boarding" }).success).toBe(true);
    for (const value of [{ category: "Unknown" }, { location: "x".repeat(161) }, { pickupRequired: "false" }, { petIds: ["invalid"] }]) {
      expect(requestDraftSchema.safeParse(value).success).toBe(false);
    }
  });
});
