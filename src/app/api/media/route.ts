import { authed } from "@/backend/http";
import { uploadMedia } from "@/backend/media";
import { DomainError } from "@/shared/errors";

export const POST = authed(null, async ({ req, user }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new DomainError("VALIDATION", "Choose a photo to upload.");
  return uploadMedia(user, file);
});
