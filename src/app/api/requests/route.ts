import { authed } from "@/backend/http";
import { requestDraftSchema } from "@/backend/schemas";
import { createDraft, listRequests } from "@/backend/services/requests";

export const GET = authed(null, ({ user }) => listRequests(user));
export const POST = authed(requestDraftSchema, ({ user, body }) => createDraft(user, body));
