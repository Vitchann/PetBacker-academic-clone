import { login } from "@/backend/auth";
import { open } from "@/backend/http";
import { loginSchema } from "@/backend/schemas";

export const POST = open(loginSchema, ({ body }) => login(body));
