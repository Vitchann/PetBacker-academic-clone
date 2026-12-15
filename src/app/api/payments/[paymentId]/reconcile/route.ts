import { authed } from "@/backend/http";
import { reconcileSchema } from "@/backend/schemas";
import { reconcilePayment } from "@/backend/services/bookings";

export const POST = authed(reconcileSchema, ({ user, params, body }) => reconcilePayment(user, params.paymentId, body.outcome));
