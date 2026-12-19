import { describe, expect, it } from "vitest";
import { ownerRequestDisplay, isPastOwnerRequest } from "@/frontend/lib/request-display";
const base = { id: "request", status: "Draft", milestone: "Preparing" as const, quotationCount: 0, booking: null };
const booking = { id: "booking", status: "Confirmed", startsAt: new Date("2099-01-01"), hasReview: false };
describe("Owner request state and destination", () => {
  it("resumes Draft and keeps it separate from Submitted", () => {
    expect(ownerRequestDisplay(base)).toMatchObject({ label: "Preparing", href: "/requests/new?draft=request" });
    expect(ownerRequestDisplay({ ...base, status: "Submitted", milestone: "Open" })).toMatchObject({ label: "Open", href: "/requests/request", next: "Waiting for quotes" });
  });
  it("interest and pending payment never make the request Hired", () => {
    expect(ownerRequestDisplay({ ...base, status: "Submitted", milestone: "Open", booking: { ...booking, status: "PendingPayment" } })).toMatchObject({ label: "Open", bookingLabel: null, href: "/requests/request" });
    expect(ownerRequestDisplay({ ...base, status: "Submitted", milestone: "Receiving quotes", quotationCount: 2 })).toMatchObject({ label: "Receiving quotes", next: "Compare 2 quotes" });
  });
  it.each(["Confirmed", "Completed", "Closed", "Cancelled"])("retains Hired while the paid booking is %s", (status) => {
    const r = { ...base, status: "Hired", milestone: "Hired" as const, booking: { ...booking, status } };
    expect(ownerRequestDisplay(r)).toMatchObject({ label: "Hired", href: "/bookings/booking" });
    expect(isPastOwnerRequest(r)).toBe(["Closed", "Cancelled"].includes(status));
  });
  it("retains Cancelled history without linking an unpaid booking", () => {
    const r = { ...base, status: "Cancelled", milestone: "Cancelled" as const, booking: { ...booking, status: "Cancelled" } };
    expect(ownerRequestDisplay(r)).toMatchObject({ label: "Cancelled", href: "/requests/request", bookingLabel: null, next: "" });
    expect(isPastOwnerRequest(r)).toBe(true);
  });
});
