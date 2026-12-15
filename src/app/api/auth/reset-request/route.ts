import { requestPasswordReset } from "@/backend/auth";
import { open } from "@/backend/http";
import { resetRequestSchema } from "@/backend/schemas";

export const POST = open(resetRequestSchema, ({ body }) => requestPasswordReset(body.email));
