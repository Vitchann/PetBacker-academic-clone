"use client";

import clsx from "clsx";
import { Check, Copy, Heart, ImageOff, MapPin, Search, Share2, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ListingDto } from "@/backend/services/listings";
import { api, useAction } from "@/frontend/lib/api";
import { CATEGORIES, SPECIES, WEIGHT_BANDS } from "@/shared/constants";
import { CITIES } from "@/shared/matching";
import { formatMoney } from "@/shared/money";
import { Dialog, useToast } from "./overlays";
import { Button, Field, Input, Notice, Rating, Select, buttonClass } from "./ui";

export function CityOptions({ id }: { id: string }) {
  return (
    <datalist id={id}>
      {CITIES.map((c) => (
        <option key={c} value={c} />
      ))}
    </datalist>
  );
}

// ── UC-02 ──

export function HeroSearch() {
  return (
    <form action="/services" className="grid gap-3 rounded-2xl bg-white p-4 shadow-raised md:grid-cols-[1.1fr_1.3fr_1fr_auto] md:items-end">
      <Field label="Service" name="category">
        <Select id="category" defaultValue="Pet Boarding">
          {CATEGORIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Location" name="location">
        <Input id="location" list="hero-cities" placeholder="City or district" defaultValue="Ho Chi Minh City" />
        <CityOptions id="hero-cities" />
      </Field>
      <Field label="Pet type" name="species">
        <Select id="species" defaultValue="">
          <option value="">Any pet</option>
          {SPECIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Button type="submit" className="w-full md:w-auto">
        <Search className="size-5" aria-hidden />
        Search
      </Button>
    </form>
  );
}

type Filters = { category?: string; location?: string; species?: string; weight?: string; sort?: string };

function FilterFields({ filters, prefix, pending }: { filters: Filters; prefix: string; pending: boolean }) {
  const id = (n: string) => `${prefix}-${n}`;
  return (
    <div className="space-y-4">
      <Field label="Service" name={id("category")}>
        <Select id={id("category")} name="category" defaultValue={filters.category ?? ""}>
          <option value="">All services</option>
          {CATEGORIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Location" name={id("location")}>
        <Input id={id("location")} name="location" list={id("cities")} placeholder="City or district" defaultValue={filters.location} />
        <CityOptions id={id("cities")} />
      </Field>
      <Field label="Pet type" name={id("species")}>
        <Select id={id("species")} name="species" defaultValue={filters.species ?? ""}>
          <option value="">Any pet</option>
          {SPECIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field label="Pet size" name={id("weight")}>
        <Select id={id("weight")} name="weight" defaultValue={filters.weight ?? ""}>
          <option value="">Any size</option>
          {WEIGHT_BANDS.map((w) => (
            <option key={w}>{w}</option>
          ))}
        </Select>
      </Field>
      <Field label="Sort by" name={id("sort")}>
        <Select id={id("sort")} name="sort" defaultValue={filters.sort ?? ""}>
          <option value="">Best reviewed</option>
          <option value="price-asc">Lowest price</option>
          <option value="price-desc">Highest price</option>
        </Select>
      </Field>
      <Button type="submit" className="w-full">
        Show results
      </Button>
      {pending && <p role="status" className="text-sm text-muted">Loading services…</p>}
      <Link href="/services" className={buttonClass({ variant: "quiet" }, "w-full")}>
        Clear filters
      </Link>
    </div>
  );
}

export function SearchFilters({ filters }: { filters: Filters }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const active = [filters.category, filters.location, filters.species, filters.weight].filter(Boolean).length;
  const key = JSON.stringify(filters);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget)) if (v) q.set(k, String(v));
    setOpen(false);
    startTransition(() => router.push(`/services?${q}`));
  }

  return (
    <>
      <aside className="hidden lg:block">
        <form key={key} onSubmit={submit} className="sticky top-24 rounded-2xl border border-line bg-white p-5 shadow-card" aria-label="Search filters">
          <FilterFields filters={filters} prefix="side" pending={pending} />
        </form>
      </aside>
      <div className="lg:hidden">
        <Button variant="outline" onClick={() => setOpen(true)} className="w-full">
          <SlidersHorizontal className="size-5" aria-hidden />
          Filters{active ? ` (${active})` : ""}
        </Button>
        {pending && <p role="status" className="mt-2 text-sm text-muted">Loading services…</p>}
        <Dialog open={open} onClose={() => setOpen(false)} title="Filters">
          <form onSubmit={submit}>
            <FilterFields filters={filters} prefix="sheet" pending={pending} />
          </form>
        </Dialog>
      </div>
    </>
  );
}

// ── Listing card ──

function ListingPhoto({ src, alt, className, lazy = false }: { src?: string; alt: string; className?: string; lazy?: boolean }) {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return (
    <span role="img" aria-label="Service photo unavailable" className="grid size-full place-content-center gap-2 bg-lavender text-center text-sm text-muted">
      <ImageOff className="mx-auto size-7" aria-hidden />
      <span>Photo unavailable</span>
    </span>
  );
  return <img src={src} alt={alt} loading={lazy ? "lazy" : undefined} ref={(image) => {
    // A cached failure can finish before hydration attaches onError.
    if (image?.complete && !image.naturalWidth) setFailed(src);
  }} onError={() => setFailed(src)} className={className} />;
}

export function ListingCard({ listing: l, returnTo }: { listing: ListingDto; returnTo?: string }) {
  const rate = l.rates[0];
  const accepts = [...new Set(l.petPolicies.map((p) => p.species))].join(", ");
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:shadow-raised">
      <div className="aspect-[4/3] overflow-hidden bg-lavender">
        <ListingPhoto src={l.photos[0]} alt="" lazy className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[17px] leading-snug">
            <Link href={`/services/${l.id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`} className="after:absolute after:inset-0">
              {l.title}
            </Link>
          </h3>
          {l.rating.count > 0 && <Rating {...l.rating} className="mt-0.5" />}
        </div>
        <p className="mt-1 text-sm text-muted">
          {l.category} by {l.backerName}
        </p>
        <p className="mt-2 flex items-start gap-1.5 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          {l.location}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="text-sm text-muted">{accepts}</p>
          {rate && (
            <p className="text-right whitespace-nowrap">
              <strong className="text-[17px]">{formatMoney(rate.amount, rate.currency)}</strong>
              <span className="text-sm text-muted"> / {rate.unit}</span>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [current, setCurrent] = useState(0);
  return (
    <div>
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-lavender md:aspect-[16/9]">
        <ListingPhoto src={photos[current] ?? photos[0]} alt={`${title}, photo ${current + 1} of ${photos.length}`} className="size-full object-cover" />
      </div>
      {photos.length > 1 && (
        <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto p-1">
          {photos.map((p, n) => (
            <button key={p} type="button" onClick={() => setCurrent(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === current} className={clsx("size-[72px] shrink-0 overflow-hidden rounded-xl border-2", n === current ? "border-brand" : "border-transparent opacity-80 hover:opacity-100")}>
              <ListingPhoto src={p} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── UC-09 ──

export function FavoriteButton({ listingId, initial, signedIn, removeOnly = false }: { listingId: string; initial: boolean; signedIn: boolean; removeOnly?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error } = useAction();
  // Always render the server value, including refreshes whose value equals the previous prop.
  const on = initial;
  const [refreshing, startRefresh] = useTransition();
  const busy = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    const refresh = () => { if (!busy.current && document.visibilityState === "visible") router.refresh(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("petbacker-favorites");
      channel.current.onmessage = refresh;
    }
    // A different tab can save before this page finishes hydration and subscribes.
    refresh();
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      channel.current?.close();
      channel.current = null;
    };
  }, [router, signedIn]);
  return (
    <div className={removeOnly ? "space-y-2" : "max-w-48 space-y-2"}>
      <Button
        variant="outline"
        size="sm"
        pending={pending || refreshing}
        aria-pressed={on}
        onClick={() => {
          if (!signedIn) return router.push(`/login?next=/services/${listingId}`);
          if (busy.current) return;
          busy.current = true;
          const desired = removeOnly ? false : !on;
          run(
            () => api<{ favorite: boolean }>(desired ? "PUT" : "DELETE", `/favorites/${listingId}`),
            (result) => {
              toast(result.favorite ? "Added to My Favorites" : "Removed from My Favorites");
              channel.current?.postMessage("changed");
              startRefresh(() => router.refresh());
            },
          ).finally(() => { busy.current = false; });
        }}
        className={removeOnly ? "w-full" : undefined}
      >
        <Heart className={clsx("size-5", on && "fill-[#e0245e] text-[#e0245e]")} aria-hidden />
        {removeOnly ? "Remove from favorites" : on ? "Saved" : "Save"}
      </Button>
      {error && <Notice tone="error" className="text-sm">{error}</Notice>}
    </div>
  );
}

// ── UC-25 and UC-26 ──

export function ShareButton({ listingId, title, recommend, className }: { listingId: string; title: string; recommend?: boolean; className?: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const label = recommend ? "Get more recommendations" : "Share";
  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      (document.getElementById("share-link") as HTMLInputElement | null)?.select();
    }
  }
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className={className}
        onClick={() => {
          setCopied(false);
          setLink(`${location.origin}/services/${listingId}`);
        }}
      >
        {!recommend && <Share2 className="size-4" aria-hidden />}
        {label}
      </Button>
      <Dialog open={Boolean(link)} onClose={() => setLink(null)} title={label}>
        <p className="mb-4 text-muted">
          {recommend ? "Send this link to friends and past customers so they can see your service and recommend you. Recommendations are separate from booking reviews." : `Anyone with this link can view “${title}”.`}
        </p>
        <Field label="Listing link" name="share-link">
          <Input id="share-link" readOnly value={link ?? ""} onFocus={(e) => e.target.select()} />
        </Field>
        <Button className="mt-4 w-full" onClick={copy}>
          {copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </Dialog>
    </>
  );
}
