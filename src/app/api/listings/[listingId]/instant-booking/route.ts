import { authed } from "@/backend/http";
import { instantBookingSchema } from "@/backend/schemas";
import { saveInstantBooking } from "@/backend/services/listings";

export const PUT = authed(instantBookingSchema, ({ user, params, body }) => saveInstantBooking(user, params.listingId, body));
