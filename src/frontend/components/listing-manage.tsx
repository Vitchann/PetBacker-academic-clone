"use client";

import clsx from "clsx";
import { ChevronDown, Ellipsis, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { getOwnListing, ListingDto } from "@/backend/services/listings";
import { api, useAction, type Fields } from "@/frontend/lib/api";
import { CATEGORIES, CURRENCIES, SPECIES, UNITS, WEIGHT_BANDS } from "@/shared/constants";
import { fromLocalInput, toLocalInput } from "@/shared/dates";
import { formatMoney } from "@/shared/money";
import { CityOptions, ShareButton } from "./discovery";
import { Dialog, useToast } from "./overlays";
import { PhotoUploader } from "./photo-uploader";
import { Button, Card, Field, FieldError, Input, LinkButton, Notice, Select, StatusBadge, Textarea, buttonClass } from "./ui";

type OwnListing = Awaited<ReturnType<typeof getOwnListing>>;
type Rate = { key: number; label: string; amount: string; unit: string; description: string };

const CARE = [
  ["supervision", "Supervision", ["Someone is home all day", "Not left alone for more than 3 hours", "Evenings and nights"]],
  ["sleepingArrangement", "Sleeping arrangement", ["Wherever your pet likes", "Own bed or crate", "Own room"]],
  ["toiletBreaks", "Toilet breaks", ["As needed", "3 times a day", "4 times a day"]],
  ["walks", "Walks", ["1 walk a day", "2 walks a day", "3 walks a day"]],
  ["housingType", "Housing type", ["House", "Apartment", "Townhouse"]],
  ["outdoorSpace", "Outdoor space", ["Fenced garden", "Balcony", "None"]],
] as const;

const SECTIONS = ["basics", "description", "rates", "photos", "location"] as const;
type Section = (typeof SECTIONS)[number];
const TITLES: Record<Section, string> = { basics: "Basics", description: "Description", rates: "Rates & availability", photos: "Photos", location: "Location" };

const sectionOf = (field: string): Section =>
  /^(category|title|capacity|petPolicies)/.test(field) ? "basics" : /^(description|care)/.test(field) ? "description" : /^(rates|currency)/.test(field) ? "rates" : /Photos/.test(field) ? "photos" : "location";

/** UC-22 walks through the sections in order; UC-23 shows them as the editing categories seen in the survey. */
export function ListingForm({ listing }: { listing?: OwnListing }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields, setFields } = useAction();
  const creating = !listing;
  const [open, setOpen] = useState<Section | null>(creating ? "basics" : null);
  const [f, setF] = useState({
    category: listing?.category ?? "",
    title: listing?.title ?? "",
    capacity: listing?.capacity?.toString() ?? "",
    petPolicies: listing?.petPolicies ?? [],
    description: listing?.description ?? "",
    care: listing?.care ?? { supervision: null, sleepingArrangement: null, toiletBreaks: null, walks: null, housingType: null, outdoorSpace: null, emergencyTransport: null },
    currency: listing?.rates[0]?.currency ?? "VND",
    petPhotos: listing?.petPhotos ?? [],
    placePhotos: listing?.placePhotos ?? [],
    location: listing?.location ?? "",
  });
  const set = (patch: Partial<typeof f>) => {
    setF((v) => ({ ...v, ...patch }));
    setFields((errors) => Object.fromEntries(Object.entries(errors).filter(([field]) => !(field in patch))));
  };
  const [rates, setRates] = useState<Rate[]>(() =>
    listing?.rates.length
      ? listing.rates.map((r, key) => ({ key, label: r.label, amount: String(Number(r.amount)), unit: r.unit, description: r.description ?? "" }))
      : [{ key: 0, label: "", amount: "", unit: "night", description: "" }],
  );
  const changeRate = (key: number, patch: Partial<Rate>) => setRates((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function chooseCategory(name: string) {
    const unit = CATEGORIES.find((c) => c.name === name)?.unit ?? "night";
    set({ category: name });
    setRates((rs) => (creating && rs.length === 1 && !rs[0].amount ? [{ ...rs[0], label: name, unit }] : rs));
  }

  function sectionProblems(s: Section): Fields {
    const p: Fields = {};
    if (s === "basics") {
      if (!f.category) p.category = "Choose a service type.";
      if (!f.title.trim()) p.title = "Title is required.";
      if (!f.petPolicies.length) p.petPolicies = "Choose at least one accepted pet type.";
    }
    if (s === "description" && !f.description.trim()) p.description = "Description is required.";
    if (s === "rates") rates.forEach((r, n) => {
      if (!r.label.trim()) p[`rates.${n}.label`] = "Rate name is required.";
      else if (!r.amount.trim()) p[`rates.${n}.amount`] = "Enter an amount.";
    });
    if (s === "photos") {
      if (f.petPhotos.length < 3) p.petPhotos = "Add at least 3 photos of yourself or pets.";
      if (!f.placePhotos.length) p.placePhotos = "Add at least 1 photo of the service place.";
    }
    if (s === "location" && !f.location.trim()) p.location = "Location is required.";
    return p;
  }

  function save() {
    for (const s of SECTIONS) {
      const p = sectionProblems(s);
      if (Object.keys(p).length) {
        setFields(p);
        setOpen(s);
        return;
      }
    }
    const body = { ...f, capacity: f.capacity.trim() ? f.capacity : null, rates: rates.map(({ label, amount, unit, description }) => ({ label, amount, unit, description })) };
    run(
      () => api<{ id: string }>(creating ? "POST" : "PUT", creating ? "/listings" : `/listings/${listing.id}`, body),
      () => {
        toast(creating ? "Your listing is now Listed" : "Your listing was saved");
        router.push("/listings");
        router.refresh();
      },
    );
  }

  const summary: Record<Section, string> = {
    basics: [f.title, f.category].filter(Boolean).join(", ") || "Service type, title and accepted pets",
    description: f.description ? `${f.description.slice(0, 60)}${f.description.length > 60 ? "..." : ""}` : "Summary and care conditions",
    rates: rates[0]?.amount ? `${formatMoney(Number(rates[0].amount) || 0, f.currency)} / ${rates[0].unit}` : "Service rates",
    photos: `${f.petPhotos.length + f.placePhotos.length} photos`,
    location: f.location || "Where you provide the service",
  };
  const badSections = new Set(Object.keys(fields).map(sectionOf));

  const content: Record<Section, ReactNode> = {
    basics: (
      <>
        <Field label="Service type" name="category" error={fields.category}>
          <Select id="category" value={f.category} onChange={(e) => chooseCategory(e.target.value)} error={fields.category}>
            <option value="">Choose a service</option>
            {CATEGORIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Listing title" name="title" error={fields.title}>
          <Input id="title" maxLength={160} value={f.title} onChange={(e) => set({ title: e.target.value })} error={fields.title} />
        </Field>
        <AcceptedPets value={f.petPolicies} onChange={(petPolicies) => set({ petPolicies })} error={fields.petPolicies} />
        <Field label="Capacity" name="capacity" optional error={fields.capacity} hint="How many pets you take at the same time. Full dates stop new bookings.">
          <Input id="capacity" inputMode="numeric" value={f.capacity} onChange={(e) => set({ capacity: e.target.value })} error={fields.capacity} className="max-w-32" />
        </Field>
      </>
    ),
    description: (
      <>
        <Field label="Introduction and service description" name="description" error={fields.description}>
          <Textarea id="description" rows={6} maxLength={4000} value={f.description} onChange={(e) => set({ description: e.target.value })} error={fields.description} />
        </Field>
        <h3 className="text-base">Care conditions</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          {CARE.map(([key, label, options]) => (
            <Field key={key} label={label} name={key} optional error={fields[`care.${key}`]}>
              <Input id={key} list={`${key}-options`} maxLength={80} value={f.care[key] ?? ""} onChange={(e) => set({ care: { ...f.care, [key]: e.target.value || null } })} />
              <datalist id={`${key}-options`}>
                {options.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </Field>
          ))}
          <Field label="Emergency transport" name="emergency">
            <Select id="emergency" value={f.care.emergencyTransport === null ? "" : String(f.care.emergencyTransport)} onChange={(e) => set({ care: { ...f.care, emergencyTransport: e.target.value ? e.target.value === "true" : null } })}>
              <option value="">Not specified</option>
              <option value="true">Available</option>
              <option value="false">Not available</option>
            </Select>
          </Field>
        </div>
      </>
    ),
    rates: (
      <>
        <Field label="Currency" name="currency" className="max-w-40">
          <Select id="currency" value={f.currency} onChange={(e) => set({ currency: e.target.value })}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <ul className="space-y-3">
          {rates.map((r, n) => {
            const err = fields[`rates.${n}.label`] ?? fields[`rates.${n}.amount`];
            return (
              <li key={r.key} className="rounded-xl border border-line bg-canvas p-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1.3fr_1fr]">
                  <Field label="Rate name" name={`rate-${r.key}`} className="col-span-2 sm:col-span-1">
                    <Input id={`rate-${r.key}`} maxLength={80} value={r.label} onChange={(e) => changeRate(r.key, { label: e.target.value })} error={fields[`rates.${n}.label`]} />
                  </Field>
                  <Field label="Price" name={`price-${r.key}`}>
                    <Input id={`price-${r.key}`} inputMode="decimal" value={r.amount} onChange={(e) => changeRate(r.key, { amount: e.target.value })} error={fields[`rates.${n}.amount`]} />
                  </Field>
                  <Field label="Per" name={`unit-${r.key}`}>
                    <Select id={`unit-${r.key}`} value={r.unit} onChange={(e) => changeRate(r.key, { unit: e.target.value })}>
                      {UNITS.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="mt-3 flex items-end gap-2">
                  <Field label="Description" name={`rate-text-${r.key}`} optional className="min-w-0 flex-1">
                    <Input id={`rate-text-${r.key}`} maxLength={500} value={r.description} onChange={(e) => changeRate(r.key, { description: e.target.value })} />
                  </Field>
                  {rates.length > 1 && (
                    <button type="button" aria-label={`Remove rate ${n + 1}`} onClick={() => setRates(rates.filter((x) => x.key !== r.key))} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
                      <Trash2 className="size-5" aria-hidden />
                    </button>
                  )}
                </div>
                <FieldError name={`rate-${r.key}`} error={err} />
              </li>
            );
          })}
        </ul>
        <FieldError name="rates" error={fields.rates} />
        {rates.length < 10 && (
          <Button variant="quiet" onClick={() => setRates([...rates, { key: Math.max(...rates.map((r) => r.key)) + 1, label: "", amount: "", unit: rates[0].unit, description: "" }])}>
            <Plus className="size-5" aria-hidden />
            Add service rate
          </Button>
        )}
      </>
    ),
    photos: (
      <>
        <PhotoUploader id="petPhotos" label="You or pets" value={f.petPhotos} onChange={(petPhotos) => set({ petPhotos })} max={8} error={fields.petPhotos} hint={`At least 3 photos. You have ${f.petPhotos.length}.`} />
        <PhotoUploader id="placePhotos" label="The service place" value={f.placePhotos} onChange={(placePhotos) => set({ placePhotos })} max={4} error={fields.placePhotos} hint={`At least 1 photo. You have ${f.placePhotos.length}.`} />
      </>
    ),
    location: (
      <Field label="Public location" name="location" error={fields.location} hint="District and city only. Everyone can see this. Requests from the same city are matched to you.">
        <Input id="location" list="listing-cities" maxLength={160} placeholder="District 1, Ho Chi Minh City" value={f.location} onChange={(e) => set({ location: e.target.value })} error={fields.location} />
        <CityOptions id="listing-cities" />
      </Field>
    ),
  };

  const index = open ? SECTIONS.indexOf(open) : -1;
  if (creating && open) {
    const last = index === SECTIONS.length - 1;
    return (
      <Card className="p-5 sm:p-7">
        <div role="progressbar" aria-label="Listing progress" aria-valuemin={1} aria-valuemax={SECTIONS.length} aria-valuenow={index + 1} className="mb-6 h-1.5 overflow-hidden rounded-full bg-lavender-deep">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((index + 1) / SECTIONS.length) * 100}%` }} />
        </div>
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            const p = sectionProblems(open);
            setFields(p);
            if (Object.keys(p).length) return;
            if (last) save();
            else setOpen(SECTIONS[index + 1]);
          }}
        >
          <h2 className="text-xl">{TITLES[open]}</h2>
          {error && <Notice tone="error">{error}</Notice>}
          {content[open]}
          <div className="flex justify-between gap-3 pt-2">
            {index > 0 ? (
              <Button variant="outline" onClick={() => setOpen(SECTIONS[index - 1])}>
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" pending={pending} className="min-w-32">
              {last ? "Create listing" : "Next"}
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <form
      noValidate
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {error && <Notice tone="error">{error}</Notice>}
      {SECTIONS.map((s) => (
        <Card key={s} className={clsx("overflow-hidden", badSections.has(s) && "!border-danger")}>
          <button type="button" aria-expanded={open === s} onClick={() => setOpen(open === s ? null : s)} className="flex min-h-18 w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-lavender/40">
            <span className="min-w-0">
              <span className="block font-bold">{TITLES[s]}</span>
              <span className="block truncate text-sm text-muted">{summary[s]}</span>
            </span>
            <ChevronDown className={clsx("size-5 shrink-0 transition", open === s && "rotate-180")} aria-hidden />
          </button>
          {open === s && <div className="space-y-5 border-t border-line p-5">{content[s]}</div>}
        </Card>
      ))}
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Save
      </Button>
    </form>
  );
}

type Policy = { species: string; weightBand: string | null };
function AcceptedPets({ value, onChange, error }: { value: Policy[]; onChange: (v: Policy[]) => void; error?: string }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Accepted pets and sizes</legend>
      <div className="space-y-2">
        {SPECIES.map((s) => {
          const mine = value.filter((p) => p.species === s);
          const others = value.filter((p) => p.species !== s);
          const anySize = mine.some((p) => !p.weightBand);
          return (
            <div key={s} className={clsx("rounded-xl border px-3 py-1.5", mine.length ? "border-brand bg-lavender/50" : "border-line")}>
              <label className="flex min-h-10 items-center gap-3 font-semibold">
                <input type="checkbox" checked={mine.length > 0} onChange={() => onChange(mine.length ? others : [...others, { species: s, weightBand: null }])} className="size-5 accent-brand" />
                {s}
              </label>
              {mine.length > 0 && (
                <div className="flex flex-wrap gap-x-4 pb-1.5 pl-8">
                  <label className="flex min-h-9 items-center gap-2 text-sm">
                    <input type="checkbox" checked={anySize} disabled={anySize} onChange={() => onChange([...others, { species: s, weightBand: null }])} className="size-4 accent-brand" />
                    Any size
                  </label>
                  {WEIGHT_BANDS.map((w) => {
                    const on = mine.some((p) => p.weightBand === w);
                    const sized = mine.filter((p) => p.weightBand && p.weightBand !== w);
                    const next = on ? sized : [...sized, { species: s, weightBand: w }];
                    return (
                      <label key={w} className="flex min-h-9 items-center gap-2 text-sm">
                        <input type="checkbox" checked={on} onChange={() => onChange([...others, ...(next.length ? next : [{ species: s, weightBand: null }])])} className="size-4 accent-brand" />
                        {w}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <FieldError name="petPolicies" error={error} />
    </fieldset>
  );
}

// ── Your listings, UC-24 and UC-25 ──

const ACTIONS: Record<string, { label: string; title: string; text: string; done: string }> = {
  relist: { label: "List again", title: "List this service again?", text: "The listing returns to search results and receives new jobs.", done: "Your listing is Listed again" },
  pause: { label: "Pause listing", title: "Pause this listing?", text: "It leaves search results and receives no new jobs. Your confirmed bookings stay active.", done: "Your listing is paused" },
  hide: { label: "Hide listing", title: "Hide this listing?", text: "It leaves search results, but you keep receiving new jobs. People who have the link can still open it.", done: "Your listing is hidden" },
  close: { label: "Close listing", title: "Close this listing for good?", text: "The listing and its reviews disappear from the site, and you cannot restore it. Confirmed bookings stay active.", done: "Your listing was closed" },
};
const AVAILABLE: Record<string, string[]> = { Listed: ["pause", "hide", "close"], Paused: ["relist", "hide", "close"], Hidden: ["relist", "pause", "close"], Closed: [] };

export function OwnListingCard({ listing: l }: { listing: ListingDto }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error } = useAction();
  const [menu, setMenu] = useState(false);
  const [action, setAction] = useState<string | null>(null);
  const closed = l.status === "Closed";
  const chosen = action ? ACTIONS[action] : null;
  return (
    <Card className={clsx("overflow-hidden", closed && "opacity-70")}>
      <div className="relative aspect-[16/10] bg-lavender">
        {l.photos[0] && <img src={l.photos[0]} alt="" className="size-full object-cover" />}
        <StatusBadge status={l.status} className="absolute top-3 right-3 !bg-white shadow-card" />
      </div>
      <div className="p-4">
        <h2 className="text-lg leading-snug">{l.title}</h2>
        <p className="mt-0.5 text-sm text-muted">
          {l.category}, {l.location}
        </p>
        {l.rates[0] && (
          <p className="mt-2 font-semibold">
            {formatMoney(l.rates[0].amount, l.rates[0].currency)} <span className="font-normal text-muted">/ {l.rates[0].unit}</span>
          </p>
        )}
        {!closed && (
          <div className="mt-4 flex gap-2">
            <LinkButton href={`/listings/${l.id}/edit`} size="sm" className="flex-1">
              Edit
            </LinkButton>
            <LinkButton href={`/services/${l.id}`} size="sm" variant="outline" className="flex-1">
              View
            </LinkButton>
            <Button size="sm" variant="outline" aria-label={`More options for ${l.title}`} onClick={() => setMenu(true)}>
              <Ellipsis className="size-5" aria-hidden />
            </Button>
          </div>
        )}
      </div>

      <Dialog open={menu} onClose={() => setMenu(false)} title={l.title}>
        <div className="grid gap-2.5">
          <ShareButton listingId={l.id} title={l.title} className="w-full !min-h-11" />
          <ShareButton listingId={l.id} title={l.title} recommend className="w-full !min-h-11" />
          <Link href={`/services/${l.id}?preview=1`} target="_blank" className={buttonClass({ variant: "outline" })}>
            Preview web listing
          </Link>
          {AVAILABLE[l.status].map((a) => (
            <Button
              key={a}
              variant={a === "close" ? "danger" : "outline"}
              onClick={() => {
                setMenu(false);
                setAction(a);
              }}
            >
              {ACTIONS[a].label}
            </Button>
          ))}
        </div>
      </Dialog>
      <Dialog open={Boolean(chosen)} onClose={() => setAction(null)} title={chosen?.title ?? "Listing status"}>
        <p className="text-muted">{chosen?.text}</p>
        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={() => setAction(null)}>
            Back
          </Button>
          <Button
            variant={action === "close" ? "danger" : "primary"}
            pending={pending}
            onClick={() =>
              run(
                () => api("POST", `/listings/${l.id}/status`, { action }),
                () => {
                  toast(chosen!.done);
                  setAction(null);
                  router.refresh();
                },
              )
            }
          >
            {chosen?.label}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

// ── UC-27 ──

export function InstantBookingForm({ listing }: { listing: OwnListing }) {
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const s = listing.instantBooking;
  const currency = listing.rates[0]?.currency ?? "VND";
  const [enabled, setEnabled] = useState(s.enabled);
  const [notice, setNotice] = useState(s.minimumNoticeHours?.toString() ?? "");
  const [amount, setAmount] = useState(s.amount ? String(Number(s.amount)) : "");
  const [periods, setPeriods] = useState(() => s.availability.map((a, key) => ({ key, startsAt: toLocalInput(a.startsAt), endsAt: toLocalInput(a.endsAt) })));
  return (
    <Card className="border-lavender-deep !bg-lavender/60 p-5">
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const availability = periods.filter((p) => p.startsAt && p.endsAt).map((p) => ({ startsAt: fromLocalInput(p.startsAt), endsAt: fromLocalInput(p.endsAt) }));
          run(
            () => api("PUT", `/listings/${listing.id}/instant-booking`, { enabled, minimumNoticeHours: notice || null, amount: amount || null, availability }),
            () => toast("Instant Booking settings saved"),
          );
        }}
      >
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-bold">Instant Booking</span>
            <span className="block text-sm text-muted">Settings only. In this prototype every request still waits for your quote.</span>
          </span>
          <input type="checkbox" role="switch" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-6 shrink-0 accent-brand" />
        </label>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Instant rate (${currency})`} name="ib-amount" optional error={fields.amount}>
            <Input id="ib-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={fields.amount} />
          </Field>
          <Field label="Minimum notice (hours)" name="ib-notice" optional error={fields.minimumNoticeHours}>
            <Input id="ib-notice" inputMode="numeric" value={notice} onChange={(e) => setNotice(e.target.value)} error={fields.minimumNoticeHours} />
          </Field>
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">Available periods</legend>
          <p className="mb-2 text-sm text-muted">Other dates need a normal request.</p>
          {periods.map((p, n) => (
            <div key={p.key} className="mb-2 grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Input type="datetime-local" aria-label={`Period ${n + 1} start`} value={p.startsAt} onChange={(e) => setPeriods(periods.map((x) => (x.key === p.key ? { ...x, startsAt: e.target.value } : x)))} />
              <Input type="datetime-local" aria-label={`Period ${n + 1} end`} value={p.endsAt} onChange={(e) => setPeriods(periods.map((x) => (x.key === p.key ? { ...x, endsAt: e.target.value } : x)))} className="max-sm:col-start-1" />
              <button type="button" aria-label={`Remove period ${n + 1}`} onClick={() => setPeriods(periods.filter((x) => x.key !== p.key))} className="grid size-11 place-items-center rounded-lg hover:bg-danger-soft hover:text-danger max-sm:col-start-2 max-sm:row-start-1">
                <Trash2 className="size-5" aria-hidden />
              </button>
            </div>
          ))}
          <Button variant="quiet" size="sm" onClick={() => setPeriods([...periods, { key: Math.max(-1, ...periods.map((p) => p.key)) + 1, startsAt: "", endsAt: "" }])}>
            <Plus className="size-4" aria-hidden />
            Add period
          </Button>
        </fieldset>
        <Button type="submit" variant="outline" pending={pending} className="w-full">
          Save Instant Booking
        </Button>
      </form>
    </Card>
  );
}
