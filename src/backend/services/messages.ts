import "server-only";
import type { Prisma } from "@prisma/client";
import { canPostUpdate } from "@/shared/booking-policy";
import { DomainError } from "@/shared/errors";
import { bookingMilestone, requestMilestone } from "@/shared/state";
import type { SessionUser } from "../auth";
import { db, lockRequest, tx } from "../db";

const include = {
  backer: { include: { user: true } },
  request: {
    include: {
      owner: true,
      category: true,
      quotations: { where: { status: { not: "Draft" } }, include: { listing: { select: { backer_id: true } } } },
      booking: {
        include: {
          review: true,
          care_updates: { orderBy: { recorded_at: "desc" as const } },
          quotation: { select: { listing: { select: { backer_id: true } } } },
        },
      },
    },
  },
  messages: { orderBy: { sent_at: "desc" as const }, take: 1 },
} satisfies Prisma.ConversationInclude;
type Row = Prisma.ConversationGetPayload<{ include: typeof include }>;

const member = (user: SessionUser): Prisma.ConversationWhereInput => ({ OR: [{ backer_id: user.id }, { request: { owner_id: user.id } }] });

function conversationDto(c: Row, user: SessionUser) {
  const isOwner = c.request.owner_id === user.id;
  const quotation = c.request.quotations.find((q) => q.listing.backer_id === c.backer_id) ?? null;
  const b = c.request.booking;
  const booking = b?.confirmed_at && b.quotation.listing.backer_id === c.backer_id ? b : null;
  const message = c.messages[0];
  const update = booking?.care_updates[0];
  const updateIsNewer = update && (!message || update.recorded_at > message.sent_at);
  return {
    id: c.conversation_id,
    role: isOwner ? ("owner" as const) : ("backer" as const),
    otherName: isOwner ? c.backer.user.display_name : c.request.owner.display_name,
    backerId: c.backer_id,
    requestId: c.request_id,
    requestStatus: c.request.status,
    category: c.request.category.name,
    startsAt: c.request.starts_at!,
    endsAt: c.request.ends_at!,
    milestone: booking ? bookingMilestone(booking, Boolean(booking.review)) : requestMilestone(c.request.status, quotation ? 1 : 0),
    quotationId: quotation?.quotation_id ?? null,
    bookingId: booking?.booking_id ?? null,
    canPostUpdate: !isOwner && Boolean(booking && canPostUpdate(booking).allowed),
    preview: updateIsNewer ? `Job update: ${update.body}` : (message?.body ?? null),
    lastAt: updateIsNewer ? update.recorded_at : (message?.sent_at ?? c.created_at),
    // UC-16: cancelling a request stops further Backer contact about it.
    canSend: c.request.status !== "Cancelled",
  };
}
export type ConversationDto = ReturnType<typeof conversationDto>;

export async function listConversations(user: SessionUser) {
  const rows = await db.conversation.findMany({ where: member(user), include });
  return rows.map((c) => conversationDto(c, user)).sort((a, b) => b.lastAt.getTime() - a.lastAt.getTime());
}

async function find(user: SessionUser, id: string) {
  const c = await db.conversation.findFirst({ where: { AND: [{ conversation_id: id }, member(user)] }, include });
  if (!c) throw new DomainError("NOT_FOUND", "This conversation was not found.");
  return c;
}

export type ThreadEntry = { id: string; kind: "message" | "update"; mine: boolean; body: string; mediaRef: string | null; at: Date };

/** UC-13, with UC-32 job updates shown in the same thread. */
export async function getThread(user: SessionUser, id: string) {
  const c = await find(user, id);
  const conversation = conversationDto(c, user);
  const messages = await db.message.findMany({ where: { conversation_id: id }, orderBy: { sent_at: "desc" }, take: 200 });
  const updates = conversation.bookingId ? c.request.booking!.care_updates : [];
  const entries: ThreadEntry[] = [
    ...messages.map((m) => ({ id: m.message_id, kind: "message" as const, mine: m.sender_id === user.id, body: m.body, mediaRef: null, at: m.sent_at })),
    ...updates.map((u) => ({ id: u.care_update_id, kind: "update" as const, mine: c.backer_id === user.id, body: u.body, mediaRef: u.media_ref, at: u.recorded_at })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  return { conversation, entries };
}

export async function sendMessage(user: SessionUser, id: string, body: string) {
  const c = await find(user, id);
  return tx(async (t) => {
    await lockRequest(t, c.request_id);
    const r = await t.serviceRequest.findUniqueOrThrow({ where: { request_id: c.request_id } });
    if (r.status === "Cancelled") throw new DomainError("INVALID_STATE", "This request was cancelled, so the conversation is closed.");
    const m = await t.message.create({ data: { conversation_id: id, sender_id: user.id, body } });
    return { id: m.message_id };
  });
}
