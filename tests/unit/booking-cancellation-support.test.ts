import { describe, expect, it } from "vitest";
import { cancelBookingSchema, enquirySchema } from "@/backend/schemas";
import { canReportDispute, cancellationOutcome } from "@/shared/booking-policy";

const now = new Date("2026-12-18T12:00:00+07:00");
const offset = (ms: number) => new Date(now.getTime() + ms);
const booking = { status: "Confirmed", starts_at: offset(-1), ends_at: offset(3600000), completed_at: null };
const owner = { requester: "owner" as const, reason: "dispute" as const, disputeReported: false };

describe("N3 cancellation rules P with BR-07 scoped to Owner post-check-in complaint/dispute", () => {
  it("does not require a notice for a pre-service dispute cancellation", () => {
    expect(cancellationOutcome({ ...booking, starts_at: offset(1) }, owner, now)).toMatchObject({ allowed: true, branch: "Pet Owner, before service" });
  });
  it("requires the notice exactly at start for an Owner complaint", () => {
    expect(cancellationOutcome({ ...booking, starts_at: now }, owner, now)).toMatchObject({ allowed: false, needsDispute: true });
  });
  it("allows an Owner dispute cancellation after notice, without deciding the refund", () => {
    expect(cancellationOutcome(booking, { ...owner, disputeReported: true }, now)).toMatchObject({ allowed: true, treatment: "The final refund amount is determined after the dispute is resolved." });
  });
  it.each(["personal", "other"] as const)("does not impose a complaint notice on Owner %s cancellation", (reason) => {
    expect(cancellationOutcome(booking, { ...owner, reason }, now).allowed).toBe(true);
  });
  it.each(["personal", "dispute", "other"] as const)("does not impose Owner BR-07 notice on Backer %s cancellation", (reason) => {
    expect(cancellationOutcome(booking, { ...owner, requester: "backer", reason }, now)).toMatchObject({ allowed: true, branch: "Backer, during service" });
  });
  it.each(["PendingPayment", "Completed", "Closed", "Cancelled"])("rejects cancellation of %s even with a notice", (status) => {
    expect(cancellationOutcome({ ...booking, status }, { ...owner, disputeReported: true }, now).allowed).toBe(false);
  });
});

describe("BR-10 is displayed, not an invented timestamp calculation", () => {
  it.each(["Completed", "Closed"])("does not derive a deadline from %s or completed_at", (status) => {
    for (const completed_at of [null, offset(-172800001), offset(-10 * 86400000)]) {
      expect(canReportDispute({ ...booking, status, completed_at }, now).allowed).toBe(true);
    }
  });
  it("does not use scheduled end as job completion", () => {
    expect(canReportDispute({ ...booking, ends_at: offset(-10 * 86400000) }, now).allowed).toBe(true);
  });
  it.each(["PendingPayment", "Cancelled"])("rejects intake from %s under demo eligibility P", (status) => {
    expect(canReportDispute({ ...booking, status }, now).allowed).toBe(false);
  });
});

describe("N3 intake validation", () => {
  const general = { kind: "general", type: "General enquiry", title: "Help", message: "Please help" };
  it.each([{ title: " " }, { title: "x".repeat(121) }, { message: " " }, { message: "x".repeat(4001) }, { type: "Service dispute" }, { type: "Refund request" }])("rejects invalid general intake %j", (extra) => {
    expect(enquirySchema.safeParse({ ...general, ...extra }).success).toBe(false);
  });
  it("strips forged booking/user/status fields from general support", () => {
    expect(enquirySchema.parse({ ...general, bookingId: crypto.randomUUID(), user_id: crypto.randomUUID(), status: "Resolved" })).toEqual(general);
  });
  it("requires a UUID booking context for refund/dispute", () => {
    for (const kind of ["refund", "dispute"]) expect(enquirySchema.safeParse({ ...general, kind }).success).toBe(false);
  });
  it("requires a bounded reason for cancellation", () => {
    for (const details of [" ", "x".repeat(1001)]) expect(cancelBookingSchema.safeParse({ reason: "personal", details }).success).toBe(false);
    expect(cancelBookingSchema.parse({ reason: "personal", details: " Changed plans " }).details).toBe("Changed plans");
  });
});
