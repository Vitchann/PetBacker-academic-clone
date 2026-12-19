type BookingLike = { status: string; starts_at: Date; ends_at: Date; completed_at: Date | null };
type Decision = { allowed: true } | { allowed: false; reason: string };

const yes: Decision = { allowed: true };
const no = (reason: string): Decision => ({ allowed: false, reason });

export const hasStarted = (b: BookingLike, now = new Date()) => now >= b.starts_at;

/** UC-33 (P). From starts_at, the booked Backer may confirm actual completion, even before ends_at. */
export function canComplete(b: BookingLike, now = new Date()): Decision {
  if (b.status !== "Confirmed") return no("Only a confirmed booking can be marked as completed.");
  if (!hasStarted(b, now)) return no("The service has not started yet.");
  return yes;
}

/**
 * UC-15 (P). Completed, or Confirmed once ends_at is reached, is eligible for Owner closure.
 * S17/S18 do not establish cross-actor ordering or whether the real platform permits skipping review.
 */
export function canClose(b: BookingLike, now = new Date()): Decision {
  if (b.status === "Completed") return yes;
  if (b.status !== "Confirmed") return no("Only a completed service can be closed.");
  if (now < b.ends_at) return no("You can close this booking once the Backer completes the job or the booked period ends.");
  return yes;
}

/** Stage 3 N1 / R-06 (P): updates are posted in [starts_at, ends_at). */
export function canPostUpdate(b: BookingLike, now = new Date()): Decision {
  if (b.status !== "Confirmed") return no("Job updates can only be posted while a booking is in service.");
  if (!hasStarted(b, now)) return no("Job updates open when the service starts.");
  if (now >= b.ends_at) return no("The booked service period has ended. Job updates are closed.");
  return yes;
}

/**
 * UC-19 intake eligibility (P), not BR-10 deadline enforcement.
 * BR-10 states two days after job completion, but its boundary/time zone are unverified.
 * completed_at is also set by Owner closure; it cannot establish actual job completion.
 */
export function canReportDispute(b: BookingLike, now = new Date()): Decision {
  if (b.status === "Confirmed") return hasStarted(b, now) ? yes : no("A dispute can be reported once the service has started.");
  if (b.status === "Completed" || b.status === "Closed") return yes;
  return no("A dispute cannot be reported for this booking.");
}

export type CancelReason = "personal" | "dispute" | "other";
export type Requester = "owner" | "backer";

/** UC-17 and BR-07: follows the branches of the UC-17 activity diagram. */
export function cancellationOutcome(
  b: BookingLike,
  input: { requester: Requester; reason: CancelReason; disputeReported: boolean },
  now = new Date(),
): { allowed: false; reason: string; needsDispute?: boolean } | { allowed: true; branch: string; treatment: string } {
  if (b.status !== "Confirmed") return { allowed: false, reason: "Only a paid, confirmed booking can be cancelled." };
  const started = hasStarted(b, now);

  if (input.requester === "backer") {
    return {
      allowed: true,
      branch: started ? "Backer, during service" : "Backer, before service",
      treatment: "The documented refund covers the services not provided and the service charge. The cancellation may lead to a review of the Backer's account.",
    };
  }
  if (!started) {
    return {
      allowed: true,
      branch: "Pet Owner, before service",
      treatment: "Any refund, deduction or adjustment is determined under the cancellation policy.",
    };
  }
  if (input.reason === "dispute") {
    if (!input.disputeReported) {
      return { allowed: false, needsDispute: true, reason: "Report the service dispute first. A booking in service can only be cancelled over a dispute after it has been reported." };
    }
    return {
      allowed: true,
      branch: "Pet Owner, after check-in, service dispute",
      treatment: "The final refund amount is determined after the dispute is resolved.",
    };
  }
  return {
    allowed: true,
    branch: "Pet Owner, after check-in",
    treatment: "Services already provided remain payable. The remaining period is handled under the refund conditions.",
  };
}
