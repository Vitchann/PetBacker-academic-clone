import "server-only";
import { DomainError } from "@/shared/errors";
import type { SessionUser } from "./auth";
import { db, type Tx } from "./db";

// Media bytes live in PostgreSQL so uploads work the same locally and on Vercel's read-only disk.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const REF = /^\/api\/media\/([0-9a-f-]{36})$/;

/** Trusts the file's leading bytes, not the type the browser claims. */
function sniff(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function uploadMedia(user: SessionUser, file: File) {
  if (file.size > MAX_UPLOAD_BYTES) throw new DomainError("VALIDATION", "Photos can be at most 4 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniff(bytes);
  if (!mime) throw new DomainError("VALIDATION", "Upload a JPG, PNG or WebP photo.");
  const media = await db.mediaObject.create({ data: { owner_id: user.id, mime_type: mime, bytes }, select: { media_id: true } });
  return { ref: `/api/media/${media.media_id}` };
}

/** New references must be the user's own uploads; references already on the record may stay. */
export async function assertUsableRefs(t: Tx, user: SessionUser, refs: string[], existing: string[] = []) {
  const ids = refs.filter((r) => !existing.includes(r)).map((r) => {
    const id = REF.exec(r)?.[1];
    if (!id) throw new DomainError("VALIDATION", "One of the photos is not valid. Upload it again.");
    return id;
  });
  if (!ids.length) return;
  const owned = await t.mediaObject.count({ where: { media_id: { in: ids }, owner_id: user.id } });
  if (owned !== new Set(ids).size) throw new DomainError("FORBIDDEN", "You can only attach photos that you uploaded.");
}

/** Listing photos are public. Pet photos, job updates and enquiry attachments are private (R-08, NFR-03). */
export async function readMedia(mediaId: string, viewer: SessionUser | null) {
  const ref = `/api/media/${mediaId}`;
  const media = await db.mediaObject.findUnique({ where: { media_id: mediaId } });
  if (!media) throw new DomainError("NOT_FOUND", "Not found.");
  const isPublic = Boolean(await db.listingMedia.findFirst({ where: { object_ref: ref, listing: { display_status: { not: "Closed" } } } }));
  if (!isPublic && media.owner_id !== viewer?.id && !(viewer && (await sharedWith(ref, viewer.id)))) {
    throw new DomainError("NOT_FOUND", "Not found.");
  }
  return { media, isPublic };
}

async function sharedWith(ref: string, userId: string) {
  const update = await db.careUpdate.findFirst({
    where: { media_ref: ref, booking: { OR: [{ request: { owner_id: userId } }, { quotation: { listing: { backer_id: userId } } }] } },
  });
  if (update) return true;
  const requests = await db.requestPet.findMany({ where: { pet: { media: { some: { object_ref: ref } } }, request: { status: { not: "Draft" } } }, select: { request_id: true } });
  if (!requests.length) return false;
  const { canViewJob } = await import("./services/jobs");
  for (const r of requests) if (await canViewJob(userId, r.request_id)) return true;
  return false;
}
