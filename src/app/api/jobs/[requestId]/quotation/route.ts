import { authed } from "@/backend/http";
import { sendQuotationSchema } from "@/backend/schemas";
import { sendQuotation } from "@/backend/services/jobs";

export const POST = authed(sendQuotationSchema, ({ user, params, body }) => sendQuotation(user, params.requestId, body));
