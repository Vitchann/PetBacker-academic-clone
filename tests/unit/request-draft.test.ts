import { describe, expect, it } from "vitest";
import { requestDraftSchema } from "@/backend/schemas";
import { draftDateProblems, requestProblems } from "@/shared/request-rules";
import { durationLabel, fromLocalInput, toLocalInput } from "@/shared/dates";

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
  it("allows clearing draft fields without coercing null pickup to No or null dates to 1970", () => {
    expect(requestDraftSchema.parse({ startsAt: null, endsAt: null, location: " ", pickupRequired: null })).toEqual({ startsAt: null, endsAt: null, location: "", pickupRequired: null });
  });
  it.each([false, 0, "", "2027-01-01", "not a date"])("rejects invalid timestamp %s", (startsAt) => {
    expect(requestDraftSchema.safeParse({ startsAt }).success).toBe(false);
  });
  it("round trips Vietnam local time and uses calendar nights across midnight", () => {
    const at = fromLocalInput("2027-01-01T23:30");
    expect(at.toISOString()).toBe("2027-01-01T16:30:00.000Z");
    expect(toLocalInput(at)).toBe("2027-01-01T23:30");
    expect(durationLabel(at, fromLocalInput("2027-01-02T00:30"))).toBe("1 night");
    expect(durationLabel(fromLocalInput("2027-01-01T09:00"), fromLocalInput("2027-01-01T12:00"))).toBe("3 hours");
  });
});
