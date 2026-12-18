import { authed } from "@/backend/http";
import { submitRequest } from "@/backend/services/requests";
import { requestSubmitSchema } from "@/backend/schemas";
import { DomainError } from "@/shared/errors";

export const POST = authed(null, async ({ user, params, req }) => {
  const raw = await req.text();
  let input: unknown = {};
  try { if (raw.trim()) input = JSON.parse(raw); }
  catch { throw new DomainError("VALIDATION", "The request body must be JSON."); }
  const { expectedReview } = requestSubmitSchema.parse(input);
  return submitRequest(user, params.requestId, expectedReview);
});
