import { authed } from "@/backend/http";
import { closeSchema } from "@/backend/schemas";
import { closeBooking } from "@/backend/services/bookings";

export const POST = authed(closeSchema, ({ user, params, body }) => closeBooking(user, params.bookingId, body));
