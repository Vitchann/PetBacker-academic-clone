import type { Metadata } from "next";
import { Hourglass } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/auth";
import { getBooking } from "@/backend/services/bookings";
import { getQuotations, getRequest } from "@/backend/services/requests";
import { OwnerQuotationCard } from "@/frontend/components/owner-quotation";
import { CancelRequestButton } from "@/frontend/components/request-actions";
import { RequestRefresh } from "@/frontend/components/request-refresh";
import { Card, EmptyState, Notice, PageHeader, PetPhoto, StatusBadge, SummaryRow } from "@/frontend/components/ui";
import { durationLabel, formatDateTime, refCode } from "@/shared/dates";
import { formatMoney } from "@/shared/money";
import { loadOr404 } from "../../_lib/page";

export const metadata: Metadata = { title: "Request" };

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/requests/${id}`);
  const r = await loadOr404(id, () => getRequest(user, id));
  if (r.status === "Draft") redirect(`/requests/new?draft=${id}`);
  const quotes = await getQuotations(user, id);
  const open = r.status === "Submitted";
  const unpaidBooking = open && r.booking ? await getBooking(user, r.booking.id) : null;
  const pendingPayment = unpaidBooking?.payments.find((p) => p.status === "Pending");
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title={`${r.category} request`} back={{ href: "/requests", label: "Requests" }} action={<StatusBadge status={r.milestone} />}>
        {refCode("RQ", id)}
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <section className="min-w-0">
          {r.status === "Hired" && r.booking && (
            <Notice tone="success" title="You have booked a Backer" className="mb-5">
              <Link href={`/bookings/${r.booking.id}`} className="font-semibold underline">
                View booking
              </Link>
            </Notice>
          )}
          {r.status === "Cancelled" && <Notice className="mb-5">You cancelled this request. Backers can no longer respond to it.</Notice>}
          {open && r.target?.declined && (
            <Notice tone="warn" title={`${r.target.backerName} cannot take this job`} className="mb-5">
              Cancel this request and contact another Backer, or make an open request.
            </Notice>
          )}
          {open && r.booking && (
            <Notice tone="warn" title="Payment not completed" className="mb-5">
              {pendingPayment && unpaidBooking ? (
                <>
                  <p>{formatMoney(pendingPayment.amount, pendingPayment.currency)} is awaiting a payment result. Check it before cancelling or trying another payment.</p>
                  <Link href={`/quotations/${unpaidBooking.quotationId}/book`} className="font-semibold underline">Check payment result</Link>
                </>
              ) : "Your booking is confirmed only after payment succeeds. Press Book it on a quote to continue."}
            </Notice>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">Quotes{quotes.length > 0 && ` (${quotes.length})`}</h2>
            <RequestRefresh />
          </div>
          {quotes.length ? (
            <ul className="grid gap-4">
              {quotes.map((q) => (
                <li key={q.id}>
                  <OwnerQuotationCard q={q} open={open} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Hourglass} title={open ? "Waiting for quotes" : "No quotes were received"}>
              {open && (r.target ? `${r.target.backerName} can now review your request and send a quote.` : "Matching Backers can see your request. Their quotes appear here.")}
            </EmptyState>
          )}
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <Card className="px-5 py-2">
            <h2 className="pt-3 text-lg">Request Summary</h2>
            <dl>
              {r.startsAt && r.endsAt && (
                <SummaryRow label="Dates">
                  {formatDateTime(r.startsAt)} to {formatDateTime(r.endsAt)} ({durationLabel(r.startsAt, r.endsAt)})
                </SummaryRow>
              )}
              <SummaryRow label="Location">{r.location}</SummaryRow>
              <SummaryRow label="Pets">
                <span className="flex flex-wrap gap-x-4 gap-y-2 pt-1">
                  {r.pets.map((p) => (
                    <span key={p.id} className="flex items-center gap-2">
                      <PetPhoto src={p.photos[0]} name={p.name} className="size-9 rounded-full text-sm" />
                      {p.name}
                    </span>
                  ))}
                </span>
              </SummaryRow>
              <SummaryRow label="Pet pickup service required">{r.pickupRequired ? "Yes" : "No"}</SummaryRow>
              {r.notes && <SummaryRow label="Notes">{r.notes}</SummaryRow>}
              <SummaryRow label="Sent to">{r.target ? r.target.backerName : "All matching Backers"}</SummaryRow>
            </dl>
          </Card>
          {open && <CancelRequestButton requestId={id} requestLabel={`${r.category} request`} disabled={Boolean(pendingPayment)} className="w-full" />}
        </aside>
      </div>
    </div>
  );
}
