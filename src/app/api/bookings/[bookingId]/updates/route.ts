import { authed } from "@/backend/http";
import { updateSchema } from "@/backend/schemas";
import { postUpdate } from "@/backend/services/bookings";

export const POST = authed(updateSchema, ({ user, params, body }) => postUpdate(user, params.bookingId, body));
