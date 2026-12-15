import { authed } from "@/backend/http";
import { getBooking } from "@/backend/services/bookings";

export const GET = authed(null, ({ user, params }) => getBooking(user, params.bookingId));
