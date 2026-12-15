import { authed } from "@/backend/http";
import { cancelRequest } from "@/backend/services/requests";

export const POST = authed(null, ({ user, params }) => cancelRequest(user, params.requestId));
