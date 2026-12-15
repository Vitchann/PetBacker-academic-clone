import { authed } from "@/backend/http";
import { quotationSchema } from "@/backend/schemas";
import { editQuotation } from "@/backend/services/jobs";
import { getCheckout } from "@/backend/services/bookings";

export const GET = authed(null, ({ user, params }) => getCheckout(user, params.quotationId));
export const PUT = authed(quotationSchema, ({ user, params, body }) => editQuotation(user, params.quotationId, body.items));
