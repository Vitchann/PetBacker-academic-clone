import type { Metadata } from "next";
import { ClipboardList, MapPin } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/backend/auth";
import { listRequests, type RequestDto } from "@/backend/services/requests";
import { Card, EmptyState, LinkButton, PageHeader, PetPhoto, StatusBadge } from "@/frontend/components/ui";
import { durationLabel, formatDate } from "@/shared/dates";
import { isPastOwnerRequest, ownerRequestDisplay } from "@/frontend/lib/request-display";

export const metadata: Metadata = { title: "Requests" };

export default async function RequestsPage() {
  const requests = await listRequests(await requirePageUser("/requests"));
  const groups: [string, RequestDto[]][] = [
    ["Current", requests.filter((r) => !isPastOwnerRequest(r))],
    ["Past", requests.filter(isPastOwnerRequest)],
  ];
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="Requests" action={requests.length > 0 && <LinkButton href="/requests/new">Make a request</LinkButton>} />
      {!requests.length && (
        <EmptyState icon={ClipboardList} title="You have no requests yet" action={<LinkButton href="/requests/new">Make a request</LinkButton>}>
          Tell Backers what your pet needs and compare their quotes.
        </EmptyState>
      )}
      {groups.map(
        ([title, list]) =>
          list.length > 0 && (
            <section key={title} className="mb-10">
              <h2 className="mb-4 text-xl">{title}</h2>
              <ul className="grid gap-4 lg:grid-cols-2">
                {list.map((r) => (
                  <li key={r.id}>
                    <RequestCard r={r} />
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
    </div>
  );
}

function RequestCard({ r }: { r: RequestDto }) {
  const s = ownerRequestDisplay(r);
  return (
    <Card data-testid={`request-card-${r.id}`} className="relative h-full p-5 transition hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[17px]">
          <Link href={s.href} className="after:absolute after:inset-0">
            {r.category}
          </Link>
        </h3>
        <StatusBadge status={s.label} />
      </div>
      <p className="mt-2 text-sm text-muted">Sent to: {r.target ? r.target.backerName : "All matching Backers"}</p>
      {s.bookingLabel && <p className="mt-1 text-sm text-muted">Booking: <span>{s.bookingLabel}</span></p>}
      {r.quotationCount > 0 && r.status !== "Submitted" && <p className="mt-1 text-sm text-muted">{r.quotationCount} {r.quotationCount === 1 ? "quote received" : "quotes received"}</p>}
      <p className="mt-2 font-semibold">
        {r.startsAt && r.endsAt ? (
          <>
            {formatDate(r.startsAt)} <span className="font-normal text-muted">for {durationLabel(r.startsAt, r.endsAt)}</span>
          </>
        ) : (
          <span className="font-normal text-muted">Dates not chosen</span>
        )}
      </p>
      {r.location && (
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
          {r.location}
        </p>
      )}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {r.pets.slice(0, 3).map((p) => (
            <PetPhoto key={p.id} src={p.photos[0]} name={p.name} className="size-10 rounded-full" />
          ))}
          <span className="truncate text-sm">{r.pets.map((p) => p.name).join(", ")}</span>
        </div>
        {s.next && <span className="text-right text-sm font-semibold text-brand">{s.next}</span>}
      </div>
    </Card>
  );
}
