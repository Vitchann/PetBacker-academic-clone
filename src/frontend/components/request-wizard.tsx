"use client";

import clsx from "clsx";
import { Check, ChevronLeft, CircleCheckBig, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { OwnerPetDto } from "@/backend/services/pets";
import type { RequestDto } from "@/backend/services/requests";
import { api, ApiError, useAction } from "@/frontend/lib/api";
import { CATEGORY_ICONS } from "@/frontend/lib/category-icons";
import { CATEGORIES } from "@/shared/constants";
import { dayKey, durationLabel, formatDateTime, fromLocalInput, toLocalInput } from "@/shared/dates";
import { supports } from "@/shared/matching";
import { requestFieldStep, requestProblems, type WizardStep } from "@/shared/request-rules";
import { requestReview } from "@/shared/request-review";
import { CityOptions } from "./discovery";
import { Dialog } from "./overlays";
import { PetForm } from "./pet-form";
import { Button, Card, Field, FieldError, Input, LinkButton, Notice, PetPhoto, SummaryRow, Textarea, buttonClass } from "./ui";

const STEPS: WizardStep[] = ["dates", "pets", "notes", "pickup", "summary"];
type Target = { listingId: string; title: string; backerName: string; capacity: number | null; petPolicies: { species: string; weightBand: string | null }[] };
type Submitted = { id: string; target: string | null; matchedBackers: number };

const problemsOf = (d: RequestDto) => requestProblems({ location: d.location, startsAt: d.startsAt, endsAt: d.endsAt, petIds: d.pets.map((p) => p.id), pickupRequired: d.pickupRequired });

type WizardProps = { initialDraft: RequestDto | null; category: string | null; target: Target | null; pets: OwnerPetDto[] };
const subscribeToHydration = () => () => {};

/** Native history updates preserve input; navigating back to a fresh flow resets it,
 * including when Next reuses the cached server component for /requests/new. */
export function RequestWizard(props: WizardProps) {
  // Streamed HTML can become interactive before the wizard chunk hydrates.
  // Native input at that point would be lost when controlled state takes over.
  const ready = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const routeDraft = useSearchParams().get("draft");
  const [entry, setEntry] = useState({ draft: routeDraft, version: 0 });
  if (entry.draft !== routeDraft) {
    setEntry({ draft: routeDraft, version: entry.version + (entry.draft && !routeDraft ? 1 : 0) });
  }
  return <fieldset disabled={!ready} className="min-w-0"><RequestForm key={entry.version} {...props} /></fieldset>;
}

/** UC-10 and UC-11: dates and location, pets, notes, pickup, Request Summary with Edit, Submit. */
function RequestForm({ initialDraft, category: presetCategory, target, pets: initialPets }: WizardProps) {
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
  const draftId = useRef(initialDraft?.id);
  const saving = useRef(false);
  const submitting = useRef(false);
  const [submissionUnknown, setSubmissionUnknown] = useState(false);
  const [checkingSubmission, setCheckingSubmission] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const mounted = useRef(true);
  const [transitioning, setTransitioning] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  // One snapshot per save. Later input stays in React state and queues the next save.
  const snapshot = JSON.stringify({
    category,
    startsAt: dates.startsAt ? fromLocalInput(dates.startsAt) : null,
    endsAt: dates.endsAt ? fromLocalInput(dates.endsAt) : null,
    location: dates.location.trim(), petIds: [...new Set(petIds)], notes, pickupRequired: pickup,
  });
  const [savedSnapshot, setSavedSnapshot] = useState(snapshot);
  const [attemptedSnapshot, setAttemptedSnapshot] = useState(snapshot);
  const dirty = snapshot !== savedSnapshot;

  const recoverFields = useCallback(async (error: unknown) => {
    if (!(error instanceof ApiError) || !mounted.current) return;
    const to = requestFieldStep(error.fields);
    if (!to) return;
    setEditing((wasEditing) => wasEditing || step === "summary");
    setStep(to);
    window.scrollTo({ top: 0 });
    if (error.fields.petIds) {
      // A pet may have been archived in another tab since the wizard opened.
      const active = await api<OwnerPetDto[]>("GET", "/pets").catch(() => null);
      if (active && mounted.current) {
        setPets(active);
        setPetIds((ids) => ids.filter((id) => active.some((pet) => pet.id === id)));
      }
    }
  }, [step]);

  const save = useCallback(async (onSaved?: (saved: RequestDto) => void) => {
    // Synchronous guard also covers double clicks before React paints pending.
    if (saving.current || submitting.current || submissionUnknown || !category) return;
    saving.current = true;
    setTransitioning(Boolean(onSaved));
    setAttemptedSnapshot(snapshot);
    try {
      await run(async () => {
        try {
        const body = JSON.parse(snapshot);
        if (draftId.current) return await api<RequestDto>("PATCH", `/requests/${draftId.current}`, body);
        const { id } = await api<{ id: string }>("POST", "/requests", { ...body, targetListingId: target?.listingId });
        // Keep the confirmed ID even if the follow-up read fails: retry updates it.
        draftId.current = id;
        if (mounted.current) window.history.replaceState(null, "", `/requests/new?draft=${id}`);
        return await api<RequestDto>("GET", `/requests/${id}`);
        } catch (error) {
          await recoverFields(error);
          throw error;
        }
      }, (result) => {
        if (!mounted.current) return;
        const saved = revive(result);
        setDraft(saved);
        setSavedSnapshot(snapshot);
        onSaved?.(saved);
      });
    } finally {
      saving.current = false;
      if (mounted.current) setTransitioning(false);
    }
  }, [category, run, snapshot, target?.listingId, recoverFields, submissionUnknown]);

  useEffect(() => {
    if (!dirty || pending || submissionUnknown || snapshot === attemptedSnapshot) return;
    const timer = setTimeout(() => void save(), 600);
    return () => clearTimeout(timer);
  }, [attemptedSnapshot, dirty, pending, save, snapshot, submissionUnknown]);

  useEffect(() => heading.current?.focus(), [step, done]);

  function go(to: WizardStep) {
    setError(null);
    setFields({});
    setStep(to);
    window.scrollTo({ top: 0 });
  }
  function summary(saved: RequestDto) {
    const problem = problemsOf(saved);
    if (problem) {
      go(problem.step);
      setEditing(true);
      setFields(problem.fields);
      return false;
    }
    setEditing(false);
    go("summary");
    return true;
  }
  const after = (saved: RequestDto) => {
    setDraft(revive(saved));
    const next = editing ? "summary" : STEPS[STEPS.indexOf(step) + 1];
    if (next === "summary") { summary(saved); return; }
    setEditing(false);
    go(next);
  };
  const edit = (to: WizardStep) => {
    if (saving.current || submitting.current || submissionUnknown) return;
    setReviewNotice(null);
    setEditing(true);
    go(to);
  };

  function saveDates() {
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
    void save(after);
  }
  const next = () => void save(after);

  function synchronize(saved: RequestDto, active: OwnerPetDto[]) {
    const nextDates = { startsAt: saved.startsAt ? toLocalInput(saved.startsAt) : "", endsAt: saved.endsAt ? toLocalInput(saved.endsAt) : "", location: saved.location ?? "" };
    const ids = saved.pets.map((pet) => pet.id);
    setDraft(saved); setCategory(saved.category); setPets(active); setDates(nextDates);
    setPetIds(ids); setNotes(saved.notes ?? ""); setPickup(saved.pickupRequired);
    const current = JSON.stringify({ category: saved.category, startsAt: nextDates.startsAt ? fromLocalInput(nextDates.startsAt) : null, endsAt: nextDates.endsAt ? fromLocalInput(nextDates.endsAt) : null, location: nextDates.location.trim(), petIds: ids, notes: saved.notes ?? "", pickupRequired: saved.pickupRequired });
    setSavedSnapshot(current); setAttemptedSnapshot(current);
  }

  async function submit() {
    if (!draft || submitting.current || saving.current || pending || dirty) return;
    submitting.current = true;
    setCheckingSubmission(true);
    setReviewNotice(null);
    const confirmed = (current: RequestDto) => {
      if (current.status === "Draft") return false;
      if (mounted.current) { router.replace(`/requests/${draft.id}`); router.refresh(); }
      return true;
    };
    try {
      await run(async () => {
        const latest = revive(await api<RequestDto>("GET", `/requests/${draft.id}`));
        if (confirmed(latest)) return null;
        if (submissionUnknown || requestReview(latest) !== requestReview(draft)) {
          const active = await api<OwnerPetDto[]>("GET", "/pets");
          synchronize(latest, active);
          setSubmissionUnknown(false);
          setReviewNotice(submissionUnknown ? "This request is still a draft. Review it before submitting again." : "This draft changed. Review the latest saved details before submitting.");
          summary(latest);
          return null;
        }
        if (!summary(latest)) return null;
        setSubmissionUnknown(true);
        try {
          return await api<Submitted>("POST", `/requests/${draft.id}/submit`, { expectedReview: requestReview(latest) });
        } catch (error) {
          if (error instanceof ApiError && error.status > 0 && error.status < 500 && error.status !== 409) {
            setSubmissionUnknown(false);
            await recoverFields(error);
            throw error;
          }
          // POST may have committed before its response was lost. Reconcile by
          // reading this same owner-scoped ID; never create a replacement draft.
          const current = await api<RequestDto>("GET", `/requests/${draft.id}`).catch(() => null);
          if (current && confirmed(current)) return null;
          if (current) {
            setSubmissionUnknown(false);
            if (error instanceof ApiError && error.status === 409) {
              synchronize(revive(current), await api<OwnerPetDto[]>("GET", "/pets"));
              setReviewNotice("This draft changed. Review the latest saved details before submitting.");
              summary(revive(current));
              return null;
            }
          }
          throw error;
        }
      }, (result) => {
        if (result && mounted.current) { setSubmissionUnknown(false); setDone(result); }
      });
    } finally {
      submitting.current = false;
      if (mounted.current) setCheckingSubmission(false);
    }
  }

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
          disabled={pending || submissionUnknown}
          onClick={() => {
            const back = (saved = draft) => {
              if (editing) {
                if (saved) summary(saved);
              } else if (index > 0) go(STEPS[index - 1]);
              else router.back();
            };
            if (dirty) void save(back);
            else back();
          }}
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-lavender"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </button>
        <div role="progressbar" aria-label="Request progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={index + 1} className="h-1.5 flex-1 overflow-hidden rounded-full bg-lavender-deep">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
        </div>
        <button type="button" disabled={pending || submissionUnknown} onClick={() => void save(() => { router.push("/requests"); router.refresh(); })} aria-label="Save and exit" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-lavender disabled:opacity-55">
          <X className="size-6" aria-hidden />
        </button>
      </div>

      <p className="mb-1 font-semibold text-brand">
        {category}
        {target && ` with ${target.backerName}`}
      </p>
      <div className="mb-4 flex min-h-9 items-center gap-3 text-sm text-muted">
        <p role="status" aria-label="Draft save status" aria-live="polite">{checkingSubmission ? "Checking submission…" : submissionUnknown ? "Submission not confirmed" : pending ? "Saving…" : error ? "Changes could not be saved." : dirty ? "Unsaved changes" : draft ? "Saved" : "Not saved yet"}</p>
        {error && !submissionUnknown && <Button variant="quiet" size="sm" pending={pending} onClick={() => void save()}>Retry save</Button>}
      </div>

      {step === "dates" && (
        <Step title="When and where do you need the service?" headingRef={heading} onNext={saveDates} pending={pending} error={Object.keys(fields).length ? null : error}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Start" name="startsAt" error={fields.startsAt}>
              <Input id="startsAt" disabled={transitioning} type="datetime-local" min={`${dayKey(new Date())}T00:00`} value={dates.startsAt} onChange={(e) => setDates({ ...dates, startsAt: e.target.value })} error={fields.startsAt} />
            </Field>
            <Field label="End" name="endsAt" error={fields.endsAt}>
              <Input id="endsAt" disabled={transitioning} type="datetime-local" min={dates.startsAt || undefined} value={dates.endsAt} onChange={(e) => setDates({ ...dates, endsAt: e.target.value })} error={fields.endsAt} />
            </Field>
          </div>
          <p className="text-sm text-muted">Times are in Vietnam time (GMT+7).</p>
          {dates.startsAt && dates.endsAt && dates.endsAt > dates.startsAt && <p className="text-sm text-muted">Duration: {durationLabel(fromLocalInput(dates.startsAt), fromLocalInput(dates.endsAt))}</p>}
          <Field label="Where do you need the service?" name="location" error={fields.location} hint="District and city are enough. Share your exact address in chat later.">
            <Input id="location" disabled={transitioning} list="request-cities" maxLength={160} placeholder="District 1, Ho Chi Minh City" value={dates.location} onChange={(e) => setDates({ ...dates, location: e.target.value })} error={fields.location} />
            <CityOptions id="request-cities" />
          </Field>
        </Step>
      )}

      {step === "pets" && (
        <Step
          title="Select your pets"
          headingRef={heading}
          onNext={() => (petIds.length ? next() : setFields({ petIds: "Select at least one pet." }))}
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
                    <input type="checkbox" disabled={transitioning} checked={on} onChange={() => setPetIds(on ? petIds.filter((x) => x !== p.id) : [...petIds, p.id])} className="size-5 accent-brand" />
                  </label>
                );
              })}
              {!pets.length && <p className="text-muted">You have no pet profiles yet. Add one to continue.</p>}
            </div>
            <FieldError name="petIds" error={fields.petIds} />
          </fieldset>
          <Button variant="outline" disabled={transitioning} onClick={() => setAddingPet(true)}>
            <Plus className="size-5" aria-hidden />
            Add a pet
          </Button>
        </Step>
      )}

      {step === "notes" && (
        <Step title="Anything else the sitter will need to know?" headingRef={heading} onNext={next} pending={pending} error={error}>
          <Field label="Additional notes" name="notes" optional error={fields.notes} hint="Feeding times, medication, habits, fears.">
            <Textarea id="notes" disabled={transitioning} rows={6} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </Step>
      )}

      {step === "pickup" && (
        <Step
          title="Do you need pet pickup services?"
          headingRef={heading}
          onNext={() => (pickup === null ? setFields({ pickupRequired: "Choose whether you need pet pickup." }) : next())}
          pending={pending}
          error={fields.pickupRequired ? null : error}
        >
          <fieldset>
            <legend className="sr-only">Pet pickup</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {[true, false].map((value) => (
                <label key={String(value)} className={clsx("flex items-center gap-3 rounded-2xl border-2 bg-white p-4 font-semibold", pickup === value ? "border-brand bg-lavender/60" : "border-line hover:border-brand/40")}>
                  <input type="radio" name="pickup" disabled={transitioning} checked={pickup === value} onChange={() => setPickup(value)} className="size-5 accent-brand" />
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
          {reviewNotice && <Notice tone="warn">{reviewNotice}</Notice>}
          {submissionUnknown && !pending && <Notice tone="warn">The submission result is unknown. Check this request before editing or trying again.</Notice>}
          <Card className="px-5">
            <dl>
              <SummaryRow label="Service">{draft.category}</SummaryRow>
              <SummaryRow label="Sent to">{draft.target ? `${draft.target.title} · ${draft.target.backerName}` : "All matching Backers"}</SummaryRow>
              <SummaryRow label="Your pets" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("pets")} what="pets" />}>
                {draft.pets.map((p) => p.name).join(", ")}
              </SummaryRow>
              <SummaryRow label="Service dates" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("dates")} what="dates" />}>
                {formatDateTime(draft.startsAt)} to {formatDateTime(draft.endsAt)}
              </SummaryRow>
              <SummaryRow label="Duration" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("dates")} what="duration" />}>
                {durationLabel(draft.startsAt, draft.endsAt)}
              </SummaryRow>
              <SummaryRow label="Where you need the service" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("dates")} what="location" />}>
                {draft.location}
              </SummaryRow>
              <SummaryRow label="Anything else the sitter will need to know" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("notes")} what="notes" />}>
                {draft.notes || "-"}
              </SummaryRow>
              <SummaryRow label="Pet pickup" action={<EditLink disabled={pending || submissionUnknown} onClick={() => edit("pickup")} what="pickup" />}>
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
            disabled={dirty}
            onClick={() => void submit()}
          >
            {submissionUnknown && !pending ? "Check submission" : "Submit"}
          </Button>
        </div>
      )}


      <Dialog open={addingPet} onClose={() => setAddingPet(false)} title="Add a pet">
        <PetForm
          submitLabel="Add pet"
          onSaved={async (id) => {
            setAddingPet(false);
            setPets(await api<OwnerPetDto[]>("GET", "/pets"));
            setPetIds((ids) => [...new Set([...ids, id])]);
          }}
        />
      </Dialog>
    </div>
  );
}

/** Dates arrive from the API as ISO strings. */
const revive = (d: RequestDto): RequestDto => ({ ...d, startsAt: d.startsAt && new Date(d.startsAt), endsAt: d.endsAt && new Date(d.endsAt) });

function EditLink({ onClick, what, disabled }: { onClick: () => void; what: string; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={`Edit ${what}`} className="-my-1.5 -mr-2 min-h-11 shrink-0 rounded-lg px-2 font-semibold text-brand hover:bg-lavender disabled:opacity-55">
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
