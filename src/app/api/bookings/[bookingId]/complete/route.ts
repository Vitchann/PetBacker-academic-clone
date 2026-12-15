import { authed } from "@/backend/http";
import { completeJob } from "@/backend/services/bookings";

export const POST = authed(null, ({ user, params }) => completeJob(user, params.bookingId));
