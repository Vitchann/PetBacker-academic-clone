import { changePassword } from "@/backend/auth";
import { authed } from "@/backend/http";
import { changePasswordSchema } from "@/backend/schemas";

export const POST = authed(changePasswordSchema, ({ user, body }) => changePassword(user, body.currentPassword, body.password));
