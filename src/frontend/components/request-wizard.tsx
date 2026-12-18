"use client";

import clsx from "clsx";
import { Check, ChevronLeft, CircleCheckBig, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { OwnerPetDto } from "@/backend/services/pets";
import type { RequestDto } from "@/backend/services/requests";
import { api, useAction } from "@/frontend/lib/api";
import { CATEGORY_ICONS } from "@/frontend/lib/category-icons";
import { CATEGORIES } from "@/shared/constants";
import { dayKey, durationLabel, formatDateTime, fromLocalInput, toLocalInput } from "@/shared/dates";
import { supports } from "@/shared/matching";
import { requestProblems, type WizardStep } from "@/shared/request-rules";
import { CityOptions } from "./discovery";
import { Dialog } from "./overlays";
import { PetForm } from "./pet-form";
import { Button, Card, Field, FieldError, Input, LinkButton, Notice, PetPhoto, SummaryRow, Textarea, buttonClass } from "./ui";

const STEPS: WizardStep[] = ["dates", "pets", "notes", "pickup", "summary"];
type Target = { listingId: string; title: string; backerName: string; capacity: number | null; petPolicies: { species: string; weightBand: string | null }[] };
type Submitted = { id: string; target: string | null; matchedBackers: number };

const problemsOf = (d: RequestDto) => requestProblems({ location: d.location, startsAt: d.startsAt, endsAt: d.endsAt, petIds: d.pets.map((p) => p.id), pickupRequired: d.pickupRequired });

/** UC-10 and UC-11: dates and location, pets, notes, pickup, Request Summary with Edit, Submit. */
export function RequestWizard({ initialDraft, category: presetCategory, target, pets: initialPets }: { initialDraft: RequestDto | null; category: string | null; target: Target | null; pets: OwnerPetDto[] }) {
  const router = useRouter();
  const { run, pending, error, fields, setError, setFields } = useAction();
  const [draft, setDraft] = useState(initialDraft);
  const [pets, setPets] = useState(initialPets);
  const [category, setCategory] = useState(initialDraft?.category ?? presetCategory);
  const [step, setStep] = useState<WizardStep>(() => (initialDraft ? (problemsOf(initialDraft)?.step ?? "summary") : "dates"));
  const [editing, setEditing] = useState(false);
  const [addingPet, setAddingPet] = useState(false);
  const [done, setDone] = useState<Submitted | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const [dates, setDates] = useState({
    startsAt: draft?.startsAt ? toLocalInput(draft.startsAt) : "",
    endsAt: draft?.endsAt ? toLocalInput(draft.endsAt) : "",
    location: draft?.location ?? "",
  });
  const [petIds, setPetIds] = useState<string[]>(draft?.pets.map((p) => p.id) ?? []);
  const [notes, setNotes] = useState(draft?.notes ?? "");
  const [pickup, setPickup] = useState<boolean | null>(draft?.pickupRequired ?? null);

  useEffect(() => heading.current?.focus(), [step, done]);

  function go(to: WizardStep) {
    setError(null);
    setFields({});
    setStep(to);
    window.scrollTo({ top: 0 });
  }
  const after = (saved: RequestDto) => {
    setDraft(revive(saved));
    const next = editing ? "summary" : STEPS[STEPS.indexOf(step) + 1];
    setEditing(false);
    go(next);
  };
  const edit = (to: WizardStep) => {
    setEditing(true);
    go(to);
  };

  function saveDates() {
    const body = { startsAt: dates.startsAt ? fromLocalInput(dates.startsAt) : undefined, endsAt: dates.endsAt ? fromLocalInput(dates.endsAt) : undefined, location: dates.location };
    const missing = {
      ...(!dates.startsAt && { startsAt: "Choose a start date." }),
      ...(!dates.endsAt && { endsAt: "Choose an end date." }),
      ...(!dates.location.trim() && { location: "Enter where you need the service." }),
    };
    if (Object.keys(missing).length) {
      setError(null);
      setFields(missing);
      return;
    }
    run(async () => {
      if (draft) return api<RequestDto>("PATCH", `/requests/${draft.id}`, body);
      const { id } = await api<{ id: string }>("POST", "/requests", { ...body, category, targetListingId: target?.listingId });
      // A refresh now resumes this draft instead of starting again.
      window.history.replaceState(null, "", `/requests/new?draft=${id}`);
      return api<RequestDto>("GET", `/requests/${id}`);
    }, after);
  }
  const patch = (body: object) => run(() => api<RequestDto>("PATCH", `/requests/${draft!.id}`, body), after);

  if (done) return <Confirmation result={done} headingRef={heading} />;
  if (target && fields.targetListingId) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Notice tone="warn">{fields.targetListingId}</Notice>
        <LinkButton href={`/services?category=${encodeURIComponent(category ?? "")}`}>Find another Backer</LinkButton>
      </div>
    );
  }
  if (!category) return <CategoryStep onChoose={setCategory} />;

  const index = STEPS.indexOf(step);
  const policies = target?.petPolicies.map((p) => ({ species: p.species, weight_band: p.weightBand })) ?? [];
  const selected = pets.filter((p) => petIds.includes(p.id));
  const warnings = target
    ? [
        ...selected.filter((p) => !supports(policies, { species: p.species, weight_band: p.weightBand })).map((p) => `${p.name} is outside the pets this listing accepts.`),
        ...(target.capacity !== null && selected.length > target.capacity ? [`This listing takes up to ${target.capacity} at a time.`] : []),
      ]
    : [];

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <button
          type="button"
          aria-label="Back"
          onClick={() => {
            if (editing) {
              setEditing(false);
              go("summary");
            } else if (index > 0) go(STEPS[index - 1]);
            else router.back();
          }}
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-lavender"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
        <div role="progressbar" aria-label="Request progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={index + 1} className="h-1.5 flex-1 overflow-hidden rounded-full bg-lavender-deep">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
        </div>
        <Link href="/requests" aria-label="Save and exit" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-lavender">
          <X className="size-6" aria-hidden />
        </Link>
      </div>

      <p className="mb-1 font-semibold text-brand">
        {category}
        {target && ` with ${target.backerName}`}
      </p>

      {step === "dates" && (
        <Step title="When and where do you need the service?" headingRef={heading} onNext={saveDates} pending={pending} error={Object.keys(fields).length ? null : error}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Start" name="startsAt" error={fields.startsAt}>
              <Input id="startsAt" type="datetime-local" min={`${dayKey(new Date())}T00:00`} value={dates.startsAt} onChange={(e) => setDates({ ...dates, startsAt: e.target.value })} error={fields.startsAt} />
            </Field>
            <Field label="End" name="endsAt" error={fields.endsAt}>
              <Input id="endsAt" type="datetime-local" min={dates.startsAt || undefined} value={dates.endsAt} onChange={(e) => setDates({ ...dates, endsAt: e.target.value })} error={fields.endsAt} />
            </Field>
          </div>
          <p className="text-sm text-muted">Times are in Vietnam time (GMT+7).</p>
          <Field label="Where do you need the service?" name="location" error={fields.location} hint="District and city are enough. Share your exact address in chat later.">
            <Input id="location" list="request-cities" maxLength={160} placeholder="District 1, Ho Chi Minh City" value={dates.location} onChange={(e) => setDates({ ...dates, location: e.target.value })} error={fields.location} />
            <CityOptions id="request-cities" />
          </Field>
        </Step>
      )}

      {step === "pets" && (
        <Step
          title="Select your pets"
          headingRef={heading}
          onNext={() => (petIds.length ? patch({ petIds }) : setFields({ petIds: "Select at least one pet." }))}
          pending={pending}
          error={fields.petIds ? null : error}
        >
          <fieldset>
            <legend className="sr-only">Your pets</legend>
            <div className="space-y-3">
              {pets.map((p) => {
                const on = petIds.includes(p.id);
                return (
                  <label key={p.id} className={clsx("flex items-center gap-4 rounded-2xl border-2 bg-white p-3 transition", on ? "border-brand bg-lavender/60" : "border-line hover:border-brand/40")}>
                    <PetPhoto src={p.photos[0]} name={p.name} className="size-16 rounded-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block text-sm text-muted">{[p.species, p.breed, p.weightBand].filter(Boolean).join(", ")}</span>
                    </span>
                    <input type="checkbox" checked={on} onChange={() => setPetIds(on ? petIds.filter((x) => x !== p.id) : [...petIds, p.id])} className="size-5 accent-brand" />
                  </label>
                );
              })}
              {!pets.length && <p className="text-muted">You have no pet profiles yet. Add one to continue.</p>}
            </div>
            <FieldError name="petIds" error={fields.petIds} />
          </fieldset>
          <Button variant="outline" onClick={() => setAddingPet(true)}>
            <Plus className="size-5" aria-hidden />
            Add a pet
          </Button>
        </Step>
      )}

      {step === "notes" && (
        <Step title="Anything else the sitter will need to know?" headingRef={heading} onNext={() => patch({ notes })} pending={pending} error={error}>
          <Field label="Additional notes" name="notes" optional error={fields.notes} hint="Feeding times, medication, habits, fears.">
            <Textarea id="notes" rows={6} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </Step>
      )}

      {step === "pickup" && (
        <Step
          title="Do you need pet pickup services?"
          headingRef={heading}
          onNext={() => (pickup === null ? setFields({ pickupRequired: "Choose whether you need pet pickup." }) : patch({ pickupRequired: pickup }))}
          pending={pending}
          error={fields.pickupRequired ? null : error}
        >
          <fieldset>
            <legend className="sr-only">Pet pickup</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {[true, false].map((value) => (
                <label key={String(value)} className={clsx("flex items-center gap-3 rounded-2xl border-2 bg-white p-4 font-semibold", pickup === value ? "border-brand bg-lavender/60" : "border-line hover:border-brand/40")}>
                  <input type="radio" name="pickup" checked={pickup === value} onChange={() => setPickup(value)} className="size-5 accent-brand" />
                  {value ? "Yes, please collect my pet" : "No, I will bring my pet"}
                </label>
              ))}
            </div>
            <FieldError name="pickup" error={fields.pickupRequired} />
          </fieldset>
        </Step>
      )}

      {step === "summary" && draft?.startsAt && draft.endsAt && (
        <div className="space-y-5">
          <h1 ref={heading} tabIndex={-1} className="text-[26px] outline-none">
            Request Summary
          </h1>
          {warnings.map((w) => (
            <Notice key={w} tone="warn">
              {w} {target!.backerName} may decline this request.
            </Notice>
          ))}
          {error && <Notice tone="error">{error}</Notice>}
          <Card className="px-5">
            <dl>
              <SummaryRow label="Your pets" action={<EditLink onClick={() => edit("pets")} what="pets" />}>
                {draft.pets.map((p) => p.name).join(", ")}
              </SummaryRow>
              <SummaryRow label="Service dates" action={<EditLink onClick={() => edit("dates")} what="dates" />}>
                {formatDateTime(draft.startsAt)} to {formatDateTime(draft.endsAt)}
              </SummaryRow>
              <SummaryRow label="Duration" action={<EditLink onClick={() => edit("dates")} what="duration" />}>
                {durationLabel(draft.startsAt, draft.endsAt)}
              </SummaryRow>
              <SummaryRow label="Where you need the service" action={<EditLink onClick={() => edit("dates")} what="location" />}>
                {draft.location}
              </SummaryRow>
              <SummaryRow label="Anything else the sitter will need to know" action={<EditLink onClick={() => edit("notes")} what="notes" />}>
                {draft.notes || "-"}
              </SummaryRow>
              <SummaryRow label="Pet pickup" action={<EditLink onClick={() => edit("pickup")} what="pickup" />}>
                {draft.pickupRequired ? "Yes" : "No"}
              </SummaryRow>
            </dl>
          </Card>
          <p className="text-sm text-muted">
            {target ? `This request goes to ${target.backerName} only.` : "This request goes to Backers who match your service, location and pets."} You pay nothing until you book.
          </p>
          <Button
            size="lg"
            className="w-full"
            pending={pending}
            onClick={() =>
              run(
                () => api<Submitted>("POST", `/requests/${draft.id}/submit`),
                (r) => {
                  setDone(r);
                },
              )
            }
          >
            Submit
          </Button>
        </div>
      )}


      <Dialog open={addingPet} onClose={() => setAddingPet(false)} title="Add a pet">
        <PetForm
          submitLabel="Add pet"
          onSaved={async (id) => {
            setAddingPet(false);
            setPets(await api<OwnerPetDto[]>("GET", "/pets"));
            setPetIds((ids) => [...ids, id]);
          }}
        />
      </Dialog>
    </div>
  );
}

/** Dates arrive from the API as ISO strings. */
const revive = (d: RequestDto): RequestDto => ({ ...d, startsAt: d.startsAt && new Date(d.startsAt), endsAt: d.endsAt && new Date(d.endsAt) });

function EditLink({ onClick, what }: { onClick: () => void; what: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Edit ${what}`} className="-my-1.5 -mr-2 min-h-11 shrink-0 rounded-lg px-2 font-semibold text-brand hover:bg-lavender">
      Edit
    </button>
  );
}

function Step({ title, children, onNext, pending, error, headingRef }: { title: string; children: ReactNode; onNext: () => void; pending: boolean; error: string | null; headingRef: React.Ref<HTMLHeadingElement> }) {
  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onNext();
      }}
    >
      <h1 ref={headingRef} tabIndex={-1} className="text-[26px] leading-tight outline-none">
        {title}
      </h1>
      {error && <Notice tone="error">{error}</Notice>}
      {children}
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Next
      </Button>
    </form>
  );
}

function CategoryStep({ onChoose }: { onChoose: (c: string) => void }) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[26px]">Which service do you need?</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.name];
          return (
            <li key={c.name}>
              <button type="button" onClick={() => onChoose(c.name)} className="flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left shadow-card hover:border-brand">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender text-brand">
                  <Icon className="size-6" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{c.name}</span>
                  <span className="block text-sm text-muted">{c.blurb}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Confirmation({ result, headingRef }: { result: Submitted; headingRef: React.Ref<HTMLHeadingElement> }) {
  const none = !result.target && result.matchedBackers === 0;
  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <CircleCheckBig className="mx-auto size-14 text-success" aria-hidden />
      <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-[26px] outline-none">
        Request submitted
      </h1>
      <p className="mt-2 text-muted">
        {result.target
          ? `${result.target} can now review your request and reply with a quotation.`
          : none
            ? "No Backer matches this request yet. It stays open, and any Backer who fits later can respond."
            : `${result.matchedBackers} matching ${result.matchedBackers === 1 ? "Backer" : "Backers"} can now see your request and reply with a quotation.`}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <LinkButton href={`/requests/${result.id}`}>
          <Check className="size-5" aria-hidden />
          View request
        </LinkButton>
        <Link href="/services" className={buttonClass({ variant: "outline" })}>
          Browse services
        </Link>
      </div>
    </Card>
  );
}
