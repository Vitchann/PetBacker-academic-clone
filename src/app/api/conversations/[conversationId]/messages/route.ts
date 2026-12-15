import { authed } from "@/backend/http";
import { messageSchema } from "@/backend/schemas";
import { getThread, sendMessage } from "@/backend/services/messages";

export const GET = authed(null, ({ user, params }) => getThread(user, params.conversationId));
export const POST = authed(messageSchema, ({ user, params, body }) => sendMessage(user, params.conversationId, body.body));
