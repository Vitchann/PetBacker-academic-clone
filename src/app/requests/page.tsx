import type { Metadata } from "next";
import { ClipboardList, MapPin } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/backend/auth";
import { listRequests, type RequestDto } from "@/backend/services/requests";
import { Card, EmptyState, LinkButton, PageHeader, PetPhoto, StatusBadge } from "@/frontend/components/ui";
import { durationLabel, formatDate } from "@/shared/dates";
import { bookingMilestone } from "@/shared/state";

export const metadata: Metadata = { title: "Requests" };

function summary(r: RequestDto) {
  // An unpaid booking is not shown as a booking: the owner is still choosing.
  const booking = r.status === "Hired" ? r.booking : null;
  const label = booking ? bookingMilestone({ status: booking.status, starts_at: booking.startsAt }, booking.hasReview) : r.milestone;
  const href = booking ? `/bookings/${booking.id}` : r.status === "Draft" ? `/requests/new?draft=${r.id}` : `/requests/${r.id}`;
  let next = "";
  if (r.status === "Draft") next = "Continue your request";
  else if (r.status === "Submitted") next = r.quotationCount ? `Compare ${r.quotationCount} ${r.quotationCount === 1 ? "quote" : "quotes"}` : "Waiting for quotes";
  else if (label === "Completed") next = "Close the booking and review your Backer";
  else if (label === "In service") next = "See job updates";
  return { label, href, next };
}

const past = (r: RequestDto) => r.status === "Cancelled" || (r.status === "Hired" && ["Closed", "Cancelled"].includes(r.booking?.status ?? ""));

export default async function RequestsPage() {
  const requests = await listRequests(await requirePageUser("/requests"));
  const groups: [string, RequestDto[]][] = [
    ["Current", requests.filter((r) => !past(r))],
    ["Past", requests.filter(past)],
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
  const s = summary(r);
  return (
    <Card className="relative h-full p-5 transition hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[17px]">
          <Link href={s.href} className="after:absolute after:inset-0">
            {r.category}
          </Link>
        </h3>
        <StatusBadge status={s.label} />
      </div>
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
