import { getCurrentUser } from "@/backend/auth";
import { open } from "@/backend/http";
import { readMedia } from "@/backend/media";

export const GET = open(null, async ({ params }) => {
  const { media, isPublic } = await readMedia(params.mediaId, await getCurrentUser());
  return new Response(new Uint8Array(media.bytes), {
    headers: {
      "Content-Type": media.mime_type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPublic ? "public, max-age=3600" : "private, max-age=300",
    },
  });
});
