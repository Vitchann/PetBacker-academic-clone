import { authed } from "@/backend/http";
import { listConversations } from "@/backend/services/messages";

export const GET = authed(null, ({ user }) => listConversations(user));
