import { authed } from "@/backend/http";
import { submitRequest } from "@/backend/services/requests";

export const POST = authed(null, ({ user, params }) => submitRequest(user, params.requestId));
