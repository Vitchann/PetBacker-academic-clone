import { describe, expect, it } from "vitest";
import { canClose, canComplete } from "@/shared/booking-policy";

const now = new Date("2026-12-18T12:00:00+07:00");
const offset = (milliseconds: number) => new Date(now.getTime() + milliseconds);
const booking = { status: "Confirmed", starts_at: offset(-3600000), ends_at: offset(3600000), completed_at: null };

describe("N2 website conventions P, not a claim about S17/S18 cross-actor ordering", () => {
  it.each(["PendingPayment", "Completed", "Closed", "Cancelled"])("does not Complete a %s booking", (status) => {
    expect(canComplete({ ...booking, status }, now).allowed).toBe(false);
  });
  it.each([
    ["before start", offset(1), false],
    ["exactly at start", now, true],
    ["after start but before booked end", offset(-1), true],
  ] as const)("Complete eligibility: %s", (_label, starts_at, allowed) => {
    expect(canComplete({ ...booking, starts_at }, now).allowed).toBe(allowed);
  });
  it("keeps Complete available after the booked end while still Confirmed", () => {
    expect(canComplete({ ...booking, ends_at: offset(-1) }, now).allowed).toBe(true);
  });
  it.each(["PendingPayment", "Cancelled", "Closed"])("does not close a %s booking", (status) => {
    expect(canClose({ ...booking, status }, now).allowed).toBe(false);
  });
  it.each([
    ["before end", offset(1), false],
    ["exactly at end", now, true],
    ["after end", offset(-1), true],
  ] as const)("Confirmed Owner closure eligibility: %s", (_label, ends_at, allowed) => {
    expect(canClose({ ...booking, ends_at }, now).allowed).toBe(allowed);
  });
  it("allows Completed closure before the booked end without adding a second waiting period", () => {
    expect(canClose({ ...booking, status: "Completed", completed_at: offset(-1) }, now).allowed).toBe(true);
  });
});
