import Link from "next/link";
import type { OwnerQuotation } from "@/backend/services/requests";
import { formatDateTime } from "@/shared/dates";
import { formatMoney } from "@/shared/money";
import { Avatar, Card, LinkButton, Rating, StatusBadge } from "./ui";

/** UC-12: display one complete server quote; booking keeps the quotation's own ID. */
export function OwnerQuotationCard({ q, open }: { q: OwnerQuotation; open: boolean }) {
  return (
    <Card className="min-w-0 p-5" data-testid="quote-card" data-quotation-id={q.id}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {q.listing.photo ? <img src={q.listing.photo} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <Avatar name={q.backer.name} />}
          <div className="min-w-0">
            <Link href={`/backers/${q.backer.id}`} className="font-bold hover:underline" title="View profile and reviews">{q.backer.name}</Link>
            <p className="break-words text-sm text-muted">
              {q.listing.status === "Closed" ? q.listing.title : <Link href={`/services/${q.listing.id}`} className="hover:underline">{q.listing.title}</Link>}
            </p>
            <Rating {...q.rating} />
          </div>
        </div>
        <p className="text-2xl font-extrabold" data-testid="quote-headline-total">{formatMoney(q.total, q.currency)}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <StatusBadge status={q.status} />
        <span>Quote v{q.version}</span>
        {q.sentAt && <span>Sent {formatDateTime(q.sentAt)}</span>}
      </div>
      <details className="mt-3 border-t border-line pt-3" open>
        <summary className="py-1 font-semibold text-brand">What is included</summary>
        <ul className="mt-2 divide-y divide-line">
          {q.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <p className="break-words">{item.itemType}</p>
                <p className="text-sm text-muted">{item.quantity} {item.unit ?? ""} × {formatMoney(item.unitAmount, q.currency)}</p>
              </div>
              <p className="text-right">{formatMoney(item.lineTotal, q.currency)}</p>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-4 border-t-2 border-line pt-3 text-lg font-bold">
          <span>Total</span>
          <span data-testid="quotation-total" className="text-right">{formatMoney(q.total, q.currency)}</span>
        </p>
      </details>
      <div className="mt-4 flex flex-wrap gap-3">
        {open && q.status === "Sent" && <LinkButton href={`/quotations/${q.id}/book?version=${q.version}`} className="flex-1 sm:flex-none">Book it</LinkButton>}
        {q.conversationId && <LinkButton href={`/messages/${q.conversationId}`} variant="outline" className="flex-1 sm:flex-none">{open ? "Message" : "View messages"}</LinkButton>}
      </div>
    </Card>
  );
}
