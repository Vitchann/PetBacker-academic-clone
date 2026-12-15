"use client";

import clsx from "clsx";
import { BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, List, MapPin, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { JobDetail, JobDto } from "@/backend/services/jobs";
import { api, useAction, type Fields } from "@/frontend/lib/api";
import { dayKey, durationLabel, formatDate, formatTime, nights, refCode } from "@/shared/dates";
import { Dialog, useToast } from "./overlays";
import { QuotationTable, QuoteEditor, type Item } from "./quotation";
import { Avatar, Button, Card, EmptyState, Field, Input, LinkButton, Notice, PetPhoto, Select, StatusBadge, SummaryRow } from "./ui";

// ── UC-29 ──

const TABS = ["All", "Negotiating", "Hired", "Upcoming"] as const;
type Tab = (typeof TABS)[number];

function inTab(j: JobDto, tab: Tab) {
  if (tab === "All") return true;
  if (tab === "Negotiating") return j.stage === "negotiating";
  if (tab === "Hired") return j.stage === "hired" || j.stage === "upcoming";
  return j.stage === "upcoming";
}

const EMPTY: Record<Tab, string> = {
  All: "No requests match your listings right now. New ones appear here as owners submit them.",
  Negotiating: "Jobs you have shown interest in or quoted for appear here.",
  Hired: "Jobs appear here once the owner has paid.",
  Upcoming: "Paid jobs that have not started yet appear here.",
};

export function JobsBoard({ jobs, hasListing }: { jobs: JobDto[]; hasListing: boolean }) {
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [calendar, setCalendar] = useState(false);
  const q = query.trim().toLowerCase();
  const matches = (j: JobDto) => [j.owner.name, j.category, j.location, refCode("RQ", j.requestId), ...j.pets.map((p) => p.name)].some((v) => v.toLowerCase().includes(q));
  const shown = jobs.filter((j) => inTab(j, tab) && (!q || matches(j)));

  return (
    <>
      <div className="mb-4 flex gap-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-muted" aria-hidden />
          <Input type="search" aria-label="Search jobs" placeholder="Search owner, pet, service or place" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </div>
        <Button variant="outline" onClick={() => setCalendar(!calendar)} aria-pressed={calendar}>
          {calendar ? <List className="size-5" aria-hidden /> : <CalendarDays className="size-5" aria-hidden />}
          <span className="max-sm:sr-only">{calendar ? "View list" : "View calendar"}</span>
        </Button>
      </div>

      {calendar ? (
        <JobCalendar jobs={jobs.filter((j) => j.bookingId && j.stage !== "past")} />
      ) : (
        <>
          <div role="tablist" aria-label="Job status" className="mb-5 flex overflow-x-auto border-b border-line">
            {TABS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx("min-h-11 shrink-0 border-b-3 px-3 font-semibold sm:px-4", tab === t ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink")}>
                {t} <span className="text-sm font-normal">{jobs.filter((j) => inTab(j, t)).length}</span>
              </button>
            ))}
          </div>
          {shown.length ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {shown.map((j) => (
                <li key={j.requestId}>
                  <JobCard job={j} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={BriefcaseBusiness}
              title={q ? "No jobs match your search" : hasListing ? "Nothing here yet" : "Create a listing to receive jobs"}
              action={!hasListing && <LinkButton href="/listings/new">Create a listing</LinkButton>}
            >
              {q ? "Try another name, service or place." : hasListing ? EMPTY[tab] : "Requests are matched to your listing's service, location and accepted pets."}
            </EmptyState>
          )}
        </>
      )}
    </>
  );
}

function JobCard({ job: j }: { job: JobDto }) {
  return (
    <Card className="relative h-full p-5 transition hover:shadow-raised">
      <div className="flex items-start gap-3">
        <Avatar name={j.owner.name} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px]">
            <Link href={`/jobs/${j.requestId}`} className="after:absolute after:inset-0">
              {j.owner.name}
            </Link>
          </h2>
          <p className="text-sm text-muted">{j.category}</p>
        </div>
        <StatusBadge status={j.label} />
      </div>
      <p className="mt-4 font-semibold">
        {formatDate(j.startsAt)} <span className="font-normal text-muted">for {durationLabel(j.startsAt, j.endsAt)}</span>
      </p>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
        {j.location}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {j.pets.slice(0, 3).map((p) => (
            <PetPhoto key={p.id} src={p.photos[0]} name={p.name} className="size-10 rounded-full" />
          ))}
          <span className="text-sm">{j.pets.map((p) => p.name).join(", ")}</span>
        </div>
        {j.directed && <span className="text-sm font-semibold text-brand">Sent to you</span>}
      </div>
    </Card>
  );
}

const noon = (k: string) => new Date(`${k}T12:00:00+07:00`);

function JobCalendar({ jobs }: { jobs: JobDto[] }) {
  const today = dayKey(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const onDay = (k: string) => jobs.filter((j) => dayKey(j.startsAt) <= k && dayKey(j.endsAt) >= k);
  const shift = (n: number) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const chosen = onDay(selected);

  return (
    <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="grid size-11 place-items-center rounded-full hover:bg-lavender">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <h2 className="text-lg">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
          <button type="button" onClick={() => shift(1)} aria-label="Next month" className="grid size-11 place-items-center rounded-full hover:bg-lavender">
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d} className="pb-1 text-xs font-semibold text-muted">
              {d}
            </span>
          ))}
          {Array.from({ length: lead }, (_, n) => (
            <span key={`lead-${n}`} />
          ))}
          {Array.from({ length: days }, (_, n) => {
            const k = `${month}-${String(n + 1).padStart(2, "0")}`;
            const count = onDay(k).length;
            const active = selected === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelected(k)}
                aria-pressed={active}
                aria-label={`${formatDate(noon(k))}, ${count} ${count === 1 ? "job" : "jobs"}`}
                className={clsx(
                  "flex aspect-square max-h-16 w-full flex-col items-center justify-center rounded-xl text-[15px]",
                  active ? "bg-brand font-bold text-white" : count ? "bg-lavender font-semibold hover:bg-lavender-deep" : "hover:bg-lavender",
                  k === today && !active && "ring-2 ring-brand",
                )}
              >
                {n + 1}
                <span className={clsx("mt-0.5 size-1.5 rounded-full", !count ? "bg-transparent" : active ? "bg-white" : "bg-brand")} />
              </button>
            );
          })}
        </div>
      </Card>
      <section aria-live="polite">
        <h2 className="mb-3 text-lg">{formatDate(noon(selected))}</h2>
        {chosen.length ? (
          <ul className="space-y-4">
            {chosen.map((j) => (
              <li key={j.requestId}>
                <JobCard job={j} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No hired jobs on this day.</p>
        )}
      </section>
    </div>
  );
}

// ── Job Summary, UC-30 and UC-31 ──

const PetFact = ({ label, value }: { label: string; value: string }) => (
  <div className="flex gap-1.5">
    <dt className="text-muted">{label}:</dt>
    <dd className="min-w-0 break-words">{value}</dd>
  </div>
);

export function JobSummary({ job }: { job: JobDetail }) {
  const count = nights(job.startsAt, job.endsAt);
  return (
    <Card className="px-5 sm:px-6">
      <div className="flex items-center gap-3 border-b border-line py-4">
        <Avatar name={job.owner.name} />
        <div>
          <p className="font-semibold">{job.owner.name}</p>
          <p className="text-sm text-muted">
            {job.category}
            {job.directed && ", sent to you directly"}
          </p>
        </div>
      </div>
      <ul className="divide-y divide-line border-b border-line">
        {job.pets.map((p) => (
          <li key={p.id} className="flex gap-4 py-4">
            <PetPhoto src={p.photos[0]} name={p.name} className="size-24 rounded-xl" />
            <dl className="min-w-0 space-y-0.5">
              <PetFact label="Name" value={p.name} />
              <PetFact label="Type" value={p.species} />
              <PetFact label="Breed" value={p.breed ?? "Not given"} />
              <PetFact label="Size" value={p.weightBand ?? "Not given"} />
            </dl>
          </li>
        ))}
      </ul>
      <dl>
        <SummaryRow label="Date service required">
          {formatDate(job.startsAt)}, {formatTime(job.startsAt)} to {formatDate(job.endsAt)}, {formatTime(job.endsAt)}
        </SummaryRow>
        <SummaryRow label={count ? "Number of nights required" : "Duration"}>{count || durationLabel(job.startsAt, job.endsAt)}</SummaryRow>
        <SummaryRow label="Location">{job.location}</SummaryRow>
        <SummaryRow label="Pet pickup service required">{job.pickupRequired ? "Yes" : "No"}</SummaryRow>
        {job.notes && <SummaryRow label="Notes from the owner">{job.notes}</SummaryRow>}
        <SummaryRow label="Job reference no.">{refCode("RQ", job.requestId)}</SummaryRow>
      </dl>
    </Card>
  );
}

/** Starts a quotation from the listing's published rates, with the quantity taken from the request. */
function suggestItems(job: JobDetail, listing: JobDetail["listings"][number]): Item[] {
  const n = Math.max(1, nights(job.startsAt, job.endsAt));
  return listing.rates
    .filter((r) => !/additional pet/i.test(r.label) || job.pets.length > 1)
    .filter((r) => !/pickup/i.test(r.label) || job.pickupRequired)
    .map((r) => {
      const perPet = /additional pet/i.test(r.label) ? job.pets.length - 1 : 1;
      return { itemType: r.label, unit: r.unit, quantity: String((r.unit === "night" || r.unit === "day" ? n : 1) * perPet), unitAmount: String(Number(r.amount)) };
    });
}

type Run = ReturnType<typeof useAction>["run"];
const formError = (error: string | null, fields: Fields) => error && !Object.keys(fields).length && <Notice tone="error" className="mb-4">{error}</Notice>;

export function JobResponse({ job }: { job: JobDetail }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const [declining, setDeclining] = useState(false);
  const [editing, setEditing] = useState(false);
  const q = job.quotation;

  if (job.declined) return <Notice title="You declined this job">It no longer appears in your Jobs list.</Notice>;
  if (q?.status === "Draft" && job.canRespond) return <RateSelection job={job} run={run} pending={pending} error={error} fields={fields} />;

  if (q && q.status !== "Draft") {
    return (
      <Card className="p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg">Your quote</h2>
          <StatusBadge status={job.label} />
        </div>
        {formError(error, fields)}
        {editing ? (
          <>
            <QuoteEditor
              initial={q.items}
              currency={q.currency}
              submitLabel="Save quote"
              pending={pending}
              fields={fields}
              suggestions={[]}
              onSubmit={(items) =>
                run(
                  () => api("PUT", `/quotations/${q.id}`, { items }),
                  () => {
                    toast("Your quote was updated");
                    setEditing(false);
                    router.refresh();
                  },
                )
              }
            />
            <Button variant="quiet" className="mt-2 w-full" onClick={() => setEditing(false)}>
              Discard changes
            </Button>
          </>
        ) : (
          <>
            <QuotationTable items={q.items} currency={q.currency} />
            <div className="mt-5 grid gap-3">
              {job.bookingId && <LinkButton href={`/bookings/${job.bookingId}`}>View booking</LinkButton>}
              {job.conversationId && (
                <LinkButton href={`/messages/${job.conversationId}`} variant="outline">
                  Message {job.owner.name}
                </LinkButton>
              )}
              {q.editable && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  Edit quote
                </Button>
              )}
            </div>
            {!q.editable && job.requestStatus === "Submitted" && <p className="mt-3 text-sm text-muted">The owner has started paying for this quote, so its items are fixed.</p>}
            {job.label === "Hired another Backer" && <p className="mt-3 text-sm text-muted">The owner chose another Backer for this request.</p>}
          </>
        )}
      </Card>
    );
  }

  if (!job.canRespond) return <Notice>{job.requestStatus === "Cancelled" ? "The owner cancelled this request." : "This job is not accepting responses from you."}</Notice>;

  return (
    <>
      {formError(error, fields)}
      {job.listings[0]?.concerns.map((c) => (
        <Notice key={c} tone="warn" className="mb-4">
          {c}
        </Notice>
      ))}
      <div className="sticky bottom-20 grid grid-cols-[1fr_2fr] gap-3 rounded-2xl border border-line bg-white p-3 shadow-raised md:bottom-4">
        <Button variant="danger" size="lg" className="!px-3 uppercase" disabled={pending} onClick={() => setDeclining(true)}>
          Decline
        </Button>
        <Button variant="success" size="lg" className="!px-3 uppercase" pending={pending} onClick={() => run(() => api("POST", `/jobs/${job.requestId}/interest`), () => router.refresh())}>
          I am interested
        </Button>
      </div>
      <DeclineDialog open={declining} onClose={() => setDeclining(false)} job={job} />
    </>
  );
}

function DeclineDialog({ open, onClose, job }: { open: boolean; onClose: () => void; job: JobDetail }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error } = useAction();
  return (
    <Dialog open={open} onClose={onClose} title="Decline this job?">
      <p className="text-muted">{job.owner.name}&apos;s request will leave your Jobs list. You cannot undo this.</p>
      {error && <Notice tone="error" className="mt-4">{error}</Notice>}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="quiet" onClick={onClose}>
          Keep job
        </Button>
        <Button
          variant="danger"
          pending={pending}
          onClick={() =>
            run(
              () => api("POST", `/jobs/${job.requestId}/decline`),
              () => {
                toast("Job declined");
                router.push("/jobs");
                router.refresh();
              },
            )
          }
        >
          Decline job
        </Button>
      </div>
    </Dialog>
  );
}

function RateSelection({ job, run, pending, error, fields }: { job: JobDetail; run: Run; pending: boolean; error: string | null; fields: Fields }) {
  const router = useRouter();
  const toast = useToast();
  const [listingId, setListingId] = useState(job.listings.find((l) => l.id === job.quotation?.listingId)?.id ?? job.listings[0].id);
  const [declining, setDeclining] = useState(false);
  const listing = job.listings.find((l) => l.id === listingId)!;
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg">Your quote</h2>
      <p className="mt-1 mb-4 text-muted">Keep the rates that apply, adjust them, then send. {job.owner.name} sees nothing until you do.</p>
      {formError(error, fields)}
      {job.listings.length > 1 && (
        <Field label="Quote from listing" name="quote-listing" className="mb-4">
          <Select id="quote-listing" value={listingId} onChange={(e) => setListingId(e.target.value)}>
            {job.listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <QuoteEditor
        key={listingId}
        initial={suggestItems(job, listing)}
        currency={listing.currency}
        submitLabel="Send quote"
        pending={pending}
        fields={fields}
        suggestions={listing.rates.map((r) => r.label)}
        onSubmit={(items) =>
          run(
            () => api("POST", `/jobs/${job.requestId}/quotation`, { listingId, items }),
            () => {
              toast(`Your quote was sent to ${job.owner.name}`);
              router.refresh();
            },
          )
        }
      />
      <Button variant="quiet" className="mt-2 w-full" onClick={() => setDeclining(true)}>
        Decline this job instead
      </Button>
      <DeclineDialog open={declining} onClose={() => setDeclining(false)} job={job} />
    </Card>
  );
}
