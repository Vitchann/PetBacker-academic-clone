import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { getBooking } from "@/backend/services/bookings";
import { BookingActions } from "@/frontend/components/booking-actions";
import { PaymentHistory } from "@/frontend/components/checkout";
import { QuotationTable } from "@/frontend/components/quotation";
import { Avatar, Card, Notice, PageHeader, PetPhoto, Stars, StatusBadge, SummaryRow } from "@/frontend/components/ui";
import { durationLabel, formatDateTime, refCode } from "@/shared/dates";
import { loadOr404, readQuery, type Query } from "../../_lib/page";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  const { id } = await params;
  const user = await requirePageUser(`/bookings/${id}`);
  const b = await loadOr404(id, () => getBooking(user, id));
  const justPaid = (await readQuery(searchParams)).paid === "1" && b.paid && b.status === "Confirmed";
  const isOwner = b.role === "owner";
  const other = isOwner ? b.backer : b.owner;
  const cancelled = b.cancellationReason?.match(/^\[(.+?)\]\s*([\s\S]*)$/);
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title={`${b.category} booking`} back={isOwner ? { href: "/requests", label: "Requests" } : { href: "/jobs", label: "Jobs" }} action={<StatusBadge status={b.milestone} />}>
        {refCode("BK", id)}
      </PageHeader>
      {justPaid && (
        <Notice tone="success" title="Payment successful. Your booking is confirmed." className="mb-5">
          {b.backer.name} can see the booking. No real money was charged.
        </Notice>
      )}
      {b.disputeReported && b.status !== "Cancelled" && (
        <Notice tone="warn" title="You reported a dispute" className="mb-5">
          Reporting it did not cancel the booking.
        </Notice>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="px-5 py-2 sm:px-6">
            <div className="flex items-center gap-3 border-b border-line py-4">
              <Avatar name={other.name} />
              <div>
                <p className="text-sm text-muted">{isOwner ? "Your Backer" : "Pet Owner"}</p>
                <p className="font-bold">{other.name}</p>
              </div>
            </div>
            <dl>
              <SummaryRow label="Service">{b.listing.title}</SummaryRow>
              <SummaryRow label="Dates">
                {formatDateTime(b.startsAt)} to {formatDateTime(b.endsAt)} ({durationLabel(b.startsAt, b.endsAt)})
              </SummaryRow>
              <SummaryRow label="Location">{b.location}</SummaryRow>
              <SummaryRow label="Pets">
                <span className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
                  {b.pets.map((p) => (
                    <span key={p.id} className="flex items-center gap-2">
                      <PetPhoto src={p.photos[0]} name={p.name} className="size-9 rounded-full text-sm" />
                      {p.name}
                    </span>
                  ))}
                </span>
              </SummaryRow>
              <SummaryRow label="Pet pickup service required">{b.pickupRequired ? "Yes" : "No"}</SummaryRow>
              {b.notes && <SummaryRow label="Notes">{b.notes}</SummaryRow>}
              {b.completedAt && <SummaryRow label="Service completed">{formatDateTime(b.completedAt)}</SummaryRow>}
              {b.cancelledAt && (
                <SummaryRow label={`Cancelled on ${formatDateTime(b.cancelledAt)}`}>{cancelled ? cancelled.slice(1).filter(Boolean).join(": ") : b.cancellationReason}</SummaryRow>
              )}
            </dl>
          </Card>

          {(b.updates.length > 0 || b.can.postUpdate.allowed) && (
            <section>
              <h2 className="mb-3 text-xl">Job updates</h2>
              {b.updates.length ? (
                <ol className="space-y-4">
                  {b.updates.map((u) => (
                    <li key={u.id}>
                      <Card className="overflow-hidden sm:flex">
                        {u.mediaRef && <img src={u.mediaRef} alt="" className="h-56 w-full shrink-0 object-cover sm:h-40 sm:w-52" />}
                        <div className="min-w-0 p-4">
                          <p className="break-words whitespace-pre-line">{u.body}</p>
                          <p className="mt-2 text-sm text-muted">{formatDateTime(u.recordedAt)}</p>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-muted">Post a photo or a short note so {b.owner.name} knows how things are going.</p>
              )}
            </section>
          )}

          {b.review && (
            <section>
              <h2 className="mb-3 text-xl">Review</h2>
              <Card className="p-5">
                <Stars value={b.review.rating} />
                {b.review.comment && <p className="mt-2 break-words whitespace-pre-line">{b.review.comment}</p>}
                <p className="mt-2 text-sm text-muted">
                  {b.owner.name}, {formatDateTime(b.review.createdAt)}
                </p>
              </Card>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          {(b.conversationId || b.can.cancel.allowed || b.can.refund.allowed) && <BookingActions booking={b} />}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-3 text-lg">Charges</h2>
            <QuotationTable items={b.items} currency={b.currency} />
            {b.payments.length > 0 && (
              <>
                <h3 className="mt-5 text-base">Payment attempts</h3>
                <PaymentHistory payments={b.payments} />
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
