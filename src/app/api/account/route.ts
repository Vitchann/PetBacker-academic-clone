import { authed } from "@/backend/http";
import { profileSchema } from "@/backend/schemas";
import { updateAccount } from "@/backend/services/account";

export const PATCH = authed(profileSchema, ({ user, body }) => updateAccount(user, body));
