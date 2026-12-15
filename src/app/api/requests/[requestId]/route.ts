import { authed } from "@/backend/http";
import { requestDraftSchema } from "@/backend/schemas";
import { discardDraft, getRequest, updateDraft } from "@/backend/services/requests";

export const GET = authed(null, ({ user, params }) => getRequest(user, params.requestId));
export const PATCH = authed(requestDraftSchema, ({ user, params, body }) => updateDraft(user, params.requestId, body));
export const DELETE = authed(null, ({ user, params }) => discardDraft(user, params.requestId));
