import type { Metadata } from "next";
import { Hourglass } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/auth";
import { getQuotations, getRequest, type OwnerQuotation } from "@/backend/services/requests";
import { QuotationTable } from "@/frontend/components/quotation";
import { CancelRequestButton } from "@/frontend/components/request-actions";
import { Avatar, Card, EmptyState, LinkButton, Notice, PageHeader, PetPhoto, Rating, StatusBadge, SummaryRow } from "@/frontend/components/ui";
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
              Your booking is confirmed only after payment succeeds. Press Book it on a quote to continue.
            </Notice>
          )}

          <h2 className="mb-3 text-xl">Quotes{quotes.length > 0 && ` (${quotes.length})`}</h2>
          {quotes.length ? (
            <ul className="grid gap-4">
              {quotes.map((q) => (
                <li key={q.id}>
                  <QuoteCard q={q} open={open} />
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
          {open && <CancelRequestButton requestId={id} className="w-full" />}
        </aside>
      </div>
    </div>
  );
}

function QuoteCard({ q, open }: { q: OwnerQuotation; open: boolean }) {
  return (
    <Card className="p-5" data-testid="quote-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {q.listing.photo ? <img src={q.listing.photo} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <Avatar name={q.backer.name} />}
          <div className="min-w-0">
            <Link href={`/backers/${q.backer.id}`} className="font-bold hover:underline">
              {q.backer.name}
            </Link>
            <p className="truncate text-sm text-muted">
              {q.listing.status === "Closed" ? (
                q.listing.title
              ) : (
                <Link href={`/services/${q.listing.id}`} className="hover:underline">
                  {q.listing.title}
                </Link>
              )}
            </p>
            <Rating {...q.rating} />
            <span className="text-sm text-muted">Quote v{q.version}</span>
          </div>
        </div>
        <p className="text-2xl font-extrabold whitespace-nowrap">{formatMoney(q.total, q.currency)}</p>
      </div>
      <details className="mt-3 border-t border-line pt-3" open>
        <summary className="py-1 font-semibold text-brand">What is included</summary>
        <div className="mt-2">
          <QuotationTable items={q.items} currency={q.currency} />
        </div>
      </details>
      <div className="mt-4 flex flex-wrap gap-3">
        {open && (
          <LinkButton href={`/quotations/${q.id}/book?version=${q.version}`} className="flex-1 sm:flex-none">
            Book it
          </LinkButton>
        )}
        {q.conversationId && (
          <LinkButton href={`/messages/${q.conversationId}`} variant="outline" className="flex-1 sm:flex-none">
            Message
          </LinkButton>
        )}
        {q.status === "Accepted" && <StatusBadge status="Accepted" className="self-center" />}
      </div>
    </Card>
  );
}
