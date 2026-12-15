import "server-only";
import { z } from "zod";
import { canReportDispute } from "@/shared/booking-policy";
import { ENQUIRY } from "@/shared/constants";
import { DomainError } from "@/shared/errors";
import type { SessionUser } from "../auth";
import { db, tx } from "../db";
import { assertUsableRefs } from "../media";
import type { enquirySchema } from "../schemas";

/** UC-18, UC-19 and UC-21. Submission only: decisions belong to Platform Operations (UC-38 to UC-40). */
export async function submitEnquiry(user: SessionUser, input: z.infer<typeof enquirySchema>) {
  return tx(async (t) => {
    let type: string;
    let bookingId: string | null = null;
    if (input.kind === "general") {
      type = input.type;
    } else {
      const b = await t.booking.findFirst({ where: { booking_id: input.bookingId, request: { owner_id: user.id } }, include: { payments: true } });
      if (!b) throw new DomainError("NOT_FOUND", "This booking was not found.", { bookingId: "Choose one of your bookings." });
      bookingId = b.booking_id;
      if (input.kind === "refund") {
        if (!b.payments.some((p) => p.status === "Succeeded")) throw new DomainError("RULE", "A refund can only be requested for a paid booking.");
        type = ENQUIRY.Refund;
      } else {
        // Reporting a dispute never changes the booking itself.
        const d = canReportDispute(b);
        if (!d.allowed) throw new DomainError("RULE", d.reason);
        type = ENQUIRY.Dispute;
      }
    }
    if (input.attachmentRef) await assertUsableRefs(t, user, [input.attachmentRef]);
    const e = await t.supportEnquiry.create({
      data: { user_id: user.id, enquiry_type: type, title: input.title, message: input.message, attachment_ref: input.attachmentRef ?? null, booking_id: bookingId },
    });
    return { id: e.enquiry_id };
  });
}

export async function listEnquiries(user: SessionUser) {
  const rows = await db.supportEnquiry.findMany({ where: { user_id: user.id }, orderBy: { created_at: "desc" } });
  return rows.map((e) => ({
    id: e.enquiry_id,
    type: e.enquiry_type,
    title: e.title,
    message: e.message,
    attachmentRef: e.attachment_ref,
    bookingId: e.booking_id,
    createdAt: e.created_at,
  }));
}
