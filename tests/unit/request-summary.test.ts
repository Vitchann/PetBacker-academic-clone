import { describe, expect, it } from "vitest";
import { requestFieldStep } from "@/shared/request-rules";

describe("request validation recovery", () => {
  it.each([
    [{ startsAt: "Past date", petIds: "Unavailable pet" }, "dates"],
    [{ location: "Missing location" }, "dates"],
    [{ petIds: "Archived pet" }, "pets"],
    [{ notes: "Too long" }, "notes"],
    [{ pickupRequired: "Choose pickup" }, "pickup"],
    [{ targetListingId: "Hidden" }, null],
  ] as const)("routes %j to %s without treating listing eligibility as an editable field", (fields, step) => {
    expect(requestFieldStep(fields)).toBe(step);
  });
});
