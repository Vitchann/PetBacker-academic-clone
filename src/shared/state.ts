import type { BookingStatus, ListingStatus, PaymentStatus, RequestStatus } from "./constants";
import { DomainError } from "./errors";

type Machine<S extends string> = Record<S, Partial<Record<string, S>>>;

/** STD-01. Preparing = Draft; Open and Receiving Quotes are both phases of Submitted. */
export const requestMachine = {
  Draft: { submit: "Submitted" },
  Submitted: { paymentSucceeds: "Hired", cancel: "Cancelled" },
  Hired: {},
  Cancelled: {},
} satisfies Machine<RequestStatus>;

/** STD-02. Scheduled and In Service are both phases of Confirmed; Reviewed = Closed with a review. */
export const bookingMachine = {
  PendingPayment: { paymentSucceeds: "Confirmed", requestCancelled: "Cancelled" },
  Confirmed: { complete: "Completed", close: "Closed", cancel: "Cancelled" },
  Completed: { close: "Closed" },
  Closed: {},
  Cancelled: {},
} satisfies Machine<BookingStatus>;

export const paymentMachine = {
  Pending: { succeed: "Succeeded", fail: "Failed" },
  Succeeded: {},
  Failed: {},
} satisfies Machine<PaymentStatus>;

/** UC-24. Closing is permanent. Relisting a paused or hidden listing is a design assumption. */
export const listingMachine = {
  Listed: { pause: "Paused", hide: "Hidden", close: "Closed" },
  Paused: { relist: "Listed", hide: "Hidden", close: "Closed" },
  Hidden: { relist: "Listed", pause: "Paused", close: "Closed" },
  Closed: {},
} satisfies Machine<ListingStatus>;

const machines = { request: requestMachine, booking: bookingMachine, payment: paymentMachine, listing: listingMachine } as const;
type MachineName = keyof typeof machines;

export function canTransition(machine: MachineName, from: string, event: string): boolean {
  const table = machines[machine] as Machine<string>;
  return Boolean(table[from]?.[event]);
}

/** Returns the next stored status, or throws when the state diagram has no such transition. */
export function transition(machine: MachineName, from: string, event: string): string {
  const next = (machines[machine] as Machine<string>)[from]?.[event];
  if (!next) {
    const action = event.replace(/([A-Z])/g, " $1").toLowerCase();
    throw new DomainError("INVALID_STATE", `This ${machine} is ${humanStatus(from)}, so "${action}" is not available.`);
  }
  return next;
}

function humanStatus(status: string) {
  return status === "PendingPayment" ? "awaiting payment" : status.toLowerCase();
}

// ── Business milestones shown to people, derived from stored data (section 3.6) ──

export type RequestMilestone = "Preparing" | "Open" | "Receiving quotes" | "Hired" | "Cancelled";

export function requestMilestone(status: string, sentQuotations: number): RequestMilestone {
  if (status === "Draft") return "Preparing";
  if (status === "Submitted") return sentQuotations > 0 ? "Receiving quotes" : "Open";
  return status as "Hired" | "Cancelled";
}

export type BookingMilestone = "Awaiting payment" | "Scheduled" | "In service" | "Completed" | "Reviewed" | "Closed" | "Cancelled";

export function bookingMilestone(b: { status: string; starts_at: Date }, hasReview: boolean, now = new Date()): BookingMilestone {
  switch (b.status) {
    case "PendingPayment":
      return "Awaiting payment";
    case "Confirmed":
      return now < b.starts_at ? "Scheduled" : "In service";
    case "Closed":
      return hasReview ? "Reviewed" : "Closed";
    default:
      return b.status as "Completed" | "Cancelled";
  }
}
