import { register } from "@/backend/auth";
import { open } from "@/backend/http";
import { registerSchema } from "@/backend/schemas";

export const POST = open(registerSchema, ({ body }) => register(body));
