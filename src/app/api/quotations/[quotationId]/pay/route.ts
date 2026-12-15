import { authed } from "@/backend/http";
import { paySchema } from "@/backend/schemas";
import { payForQuotation } from "@/backend/services/bookings";

export const POST = authed(paySchema, ({ user, params, body }) => payForQuotation(user, params.quotationId, body));
