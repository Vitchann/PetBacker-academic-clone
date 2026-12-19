import type { RequestDto } from "@/backend/services/requests";
import { bookingMilestone } from "@/shared/state";

type RequestSummary = Pick<RequestDto, "id" | "status" | "milestone" | "quotationCount" | "booking">;

/** Keep request state distinct from the milestone of a paid booking. */
export function ownerRequestDisplay(r: RequestSummary) {
  const booking = r.status === "Hired" ? r.booking : null;
  const bookingLabel = booking ? bookingMilestone({ status: booking.status, starts_at: booking.startsAt }, booking.hasReview) : null;
  const href = booking ? `/bookings/${booking.id}` : r.status === "Draft" ? `/requests/new?draft=${r.id}` : `/requests/${r.id}`;
  let next = "";
  if (r.status === "Draft") next = "Continue your request";
  else if (r.status === "Submitted") next = r.quotationCount ? `Compare ${r.quotationCount} ${r.quotationCount === 1 ? "quote" : "quotes"}` : "Waiting for quotes";
  else if (bookingLabel === "Completed") next = "Close the booking and review your Backer";
  else if (bookingLabel === "In service") next = "See job updates";
  return { label: r.milestone, bookingLabel, href, next };
}

export const isPastOwnerRequest = (r: Pick<RequestDto, "status" | "booking">) => r.status === "Cancelled" || (r.status === "Hired" && ["Closed", "Cancelled"].includes(r.booking?.status ?? ""));
