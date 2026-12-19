import { describe, expect, it } from "vitest";
import { listingSchema, quotationSchema } from "@/backend/schemas";
import { canClose, canComplete, canPostUpdate, canReportDispute, cancellationOutcome } from "@/shared/booking-policy";
import { fitsCapacity, locationMatches, sameCity, supports } from "@/shared/matching";
import { formatMoney, quotationTotal } from "@/shared/money";
import { dateProblems, requestProblems } from "@/shared/request-rules";
import { bookingMilestone, canTransition, requestMilestone, transition } from "@/shared/state";

const now = new Date("2026-03-10T12:00:00+07:00");
const h = (n: number) => new Date(now.getTime() + n * 3_600_000);
type Booking = { status: string; starts_at: Date; ends_at: Date; completed_at: Date | null };
const booking = (o: Partial<Booking> = {}): Booking => ({ status: "Confirmed", starts_at: h(-24), ends_at: h(24), completed_at: null, ...o });

describe("state machines", () => {
  it("follows the request diagram", () => {
    expect(transition("request", "Draft", "submit")).toBe("Submitted");
    expect(transition("request", "Submitted", "paymentSucceeds")).toBe("Hired");
    expect(transition("request", "Submitted", "cancel")).toBe("Cancelled");
  });
  it.each([
    ["request", "Draft", "paymentSucceeds"],
    ["request", "Hired", "cancel"],
    ["request", "Cancelled", "submit"],
    ["booking", "PendingPayment", "complete"],
    ["booking", "Completed", "cancel"],
    ["booking", "Closed", "cancel"],
    ["booking", "Cancelled", "close"],
    ["payment", "Failed", "succeed"],
    ["listing", "Closed", "relist"],
  ] as const)("rejects %s %s -> %s", (machine, from, event) => {
    expect(canTransition(machine, from, event)).toBe(false);
    expect(() => transition(machine, from, event)).toThrow();
  });
  it("derives milestones from stored data", () => {
    expect(requestMilestone("Submitted", 0)).toBe("Open");
    expect(requestMilestone("Submitted", 2)).toBe("Receiving quotes");
    expect(bookingMilestone(booking({ starts_at: h(1) }), false, now)).toBe("Scheduled");
    expect(bookingMilestone(booking(), false, now)).toBe("In service");
    expect(bookingMilestone(booking({ status: "Closed" }), true, now)).toBe("Reviewed");
  });
});

describe("booking policy", () => {
  it("allows completion and updates only after the start", () => {
    expect(canComplete(booking({ starts_at: h(1) }), now).allowed).toBe(false);
    expect(canPostUpdate(booking({ starts_at: h(1) }), now).allowed).toBe(false);
    expect(canComplete(booking(), now).allowed).toBe(true);
    expect(canPostUpdate(booking({ status: "Completed" }), now).allowed).toBe(false);
  });
  it.each([
    ["before start", { starts_at: h(1) }, false],
    ["at start", { starts_at: now }, true],
    ["just before end", { ends_at: new Date(now.getTime() + 1) }, true],
    ["at end", { ends_at: now }, false],
    ["after end", { ends_at: h(-1) }, false],
  ] as const)("limits care updates to the booked period: %s", (_label, period, allowed) => {
    expect(canPostUpdate(booking(period), now).allowed).toBe(allowed);
  });
  it("allows closure after completion or after the booked period", () => {
    expect(canClose(booking(), now).allowed).toBe(false);
    expect(canClose(booking({ ends_at: h(-1) }), now).allowed).toBe(true);
    expect(canClose(booking({ status: "Completed" }), now).allowed).toBe(true);
    expect(canClose(booking({ status: "Cancelled" }), now).allowed).toBe(false);
  });
  it("checks dispute intake status without inventing a 48-hour BR-10 deadline", () => {
    expect(canReportDispute(booking({ starts_at: h(1) }), now).allowed).toBe(false);
    expect(canReportDispute(booking(), now).allowed).toBe(true);
    expect(canReportDispute(booking({ status: "Completed", completed_at: h(-48) }), now).allowed).toBe(true);
    expect(canReportDispute(booking({ status: "Completed", completed_at: h(-48.1) }), now).allowed).toBe(true);
  });
  it("requires a reported dispute before cancelling a running service over one", () => {
    const owner = { requester: "owner" as const, reason: "dispute" as const };
    expect(cancellationOutcome(booking(), { ...owner, disputeReported: false }, now)).toMatchObject({ allowed: false, needsDispute: true });
    expect(cancellationOutcome(booking(), { ...owner, disputeReported: true }, now)).toMatchObject({ allowed: true, branch: "Pet Owner, after check-in, service dispute" });
  });
  it("separates the other cancellation branches", () => {
    const outcome = (b: Booking, requester: "owner" | "backer") => cancellationOutcome(b, { requester, reason: "personal", disputeReported: false }, now);
    expect(outcome(booking({ starts_at: h(1) }), "owner")).toMatchObject({ branch: "Pet Owner, before service" });
    expect(outcome(booking(), "owner")).toMatchObject({ branch: "Pet Owner, after check-in" });
    expect(outcome(booking(), "backer")).toMatchObject({ branch: "Backer, during service" });
    expect(outcome(booking({ status: "Completed" }), "owner").allowed).toBe(false);
  });
});

describe("matching", () => {
  it("recognises the same city in different spellings", () => {
    expect(sameCity("Quận 1, TP. Hồ Chí Minh", "Thu Duc, HCMC")).toBe(true);
    expect(sameCity("Hà Nội", "Ho Chi Minh City")).toBe(false);
  });
  it("narrows a search by district", () => {
    expect(locationMatches("Ho Chi Minh City", "District 1, Ho Chi Minh City")).toBe(true);
    expect(locationMatches("District 3, Ho Chi Minh City", "District 1, Ho Chi Minh City")).toBe(false);
  });
  it("checks species and weight band", () => {
    const policies = [{ species: "Dog", weight_band: "1-5kg" }, { species: "Cat", weight_band: null }];
    expect(supports(policies, { species: "Dog", weight_band: "20-40kg" })).toBe(false);
    expect(supports(policies, { species: "Cat", weight_band: "5-10kg" })).toBe(true);
  });
  it("uses peak occupancy, and lets bookings touch without overlapping", () => {
    const period = { starts_at: h(0), ends_at: h(48) };
    const a = { starts_at: h(0), ends_at: h(24), pets: 1 };
    const b = { starts_at: h(24), ends_at: h(48), pets: 1 };
    expect(fitsCapacity(2, 1, period, [a, b])).toBe(true);
    expect(fitsCapacity(2, 1, period, [a, b, { ...a, ends_at: h(48) }])).toBe(false);
    expect(fitsCapacity(1, 1, period, [{ starts_at: h(48), ends_at: h(72), pets: 1 }])).toBe(true);
    expect(fitsCapacity(null, 50, period, [a])).toBe(true);
  });
});

describe("money", () => {
  it("sums lines exactly", () => {
    expect(quotationTotal([{ quantity: 3, unit_amount: "0.10" }, { quantity: 1, unit_amount: "0.20" }], "USD")).toBe("0.50");
    expect(quotationTotal([{ quantity: "2", unit_amount: "150000" }, { quantity: "0.5", unit_amount: "80001" }], "VND")).toBe("340001.00");
    expect(formatMoney("340001.00", "VND")).toBe("340,001 VND");
  });
});

describe("request rules", () => {
  it("checks dates", () => {
    expect(dateProblems(h(-48), h(24), now)).toHaveProperty("startsAt");
    expect(dateProblems(h(48), h(24), now)).toHaveProperty("endsAt");
    expect(dateProblems(h(-2), h(24), now)).toEqual({});
  });
  it("points at the first incomplete step", () => {
    const d = { location: "Hanoi", startsAt: h(1), endsAt: h(24), petIds: ["x"], pickupRequired: false };
    expect(requestProblems(d, now)).toBeNull();
    expect(requestProblems({ ...d, petIds: [] }, now)?.step).toBe("pets");
    expect(requestProblems({ ...d, pickupRequired: null }, now)?.step).toBe("pickup");
    expect(requestProblems({ ...d, location: " " }, now)?.step).toBe("dates");
  });
});

describe("input schemas", () => {
  it("does not turn blank numbers into zero", () => {
    const item = { itemType: "Boarding", unit: "night", quantity: "2", unitAmount: "100" };
    expect(quotationSchema.safeParse({ items: [item] }).success).toBe(true);
    expect(quotationSchema.safeParse({ items: [{ ...item, unitAmount: "" }] }).success).toBe(false);
    expect(quotationSchema.safeParse({ items: [{ ...item, quantity: " " }] }).success).toBe(false);
    expect(quotationSchema.safeParse({ items: [] }).success).toBe(false);
  });
  it.each([null, true, false, [], ["1"], {}, "0x10", "1e2"])("rejects non-decimal quote values %j", (value) => {
    const item = { itemType: "Boarding", unit: "night", quantity: "2", unitAmount: 0 };
    expect(quotationSchema.safeParse({ items: [item] }).success).toBe(true);
    expect(quotationSchema.safeParse({ items: [{ ...item, quantity: value }] }).success).toBe(false);
    expect(quotationSchema.safeParse({ items: [{ ...item, unitAmount: value }] }).success).toBe(false);
  });
  it("names the missing part of a listing", () => {
    const result = listingSchema.safeParse({ petPolicies: [] });
    expect(result.error?.issues.map((i) => i.path[0])).toContain("petPolicies");
  });
});
