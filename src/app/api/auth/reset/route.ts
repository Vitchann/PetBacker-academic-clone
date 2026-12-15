import { resetPassword } from "@/backend/auth";
import { open } from "@/backend/http";
import { resetSchema } from "@/backend/schemas";

export const POST = open(resetSchema, ({ body }) => resetPassword(body.token, body.password));
