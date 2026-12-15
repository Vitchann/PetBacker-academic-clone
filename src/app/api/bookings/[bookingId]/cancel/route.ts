import { authed } from "@/backend/http";
import { cancelBookingSchema } from "@/backend/schemas";
import { cancelBooking } from "@/backend/services/bookings";

export const POST = authed(cancelBookingSchema, ({ user, params, body }) => cancelBooking(user, params.bookingId, body));
