import type { Metadata } from "next";
import { BadgeCheck, ChevronLeft, MapPin } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/backend/auth";
import { getListing } from "@/backend/services/listings";
import { FavoriteButton, Gallery, ShareButton } from "@/frontend/components/discovery";
import { ReviewList } from "@/frontend/components/reviews";
import { Avatar, Card, LinkButton, Notice, Rating, buttonClass } from "@/frontend/components/ui";
import { formatMoney } from "@/shared/money";
import { serviceReturnHref } from "@/frontend/lib/service-search";
import { loadOr404, readQuery, type Query } from "../../_lib/page";

type Props = { params: Promise<{ id: string }>; searchParams: Query };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: (await loadOr404(id, () => getListing(id, null)).catch(() => null))?.title ?? "Service" };
}

export default async function ServicePage({ params, searchParams }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  const l = await loadOr404(id, () => getListing(id, user));
  const query = await readQuery(searchParams);
  const back = serviceReturnHref(query.returnTo);
  const preview = l.isOwn && l.status !== "Closed" && query.preview === "1";
  const accepting = l.status === "Listed";
  const rate = l.rates[0];
  const species = [...new Set(l.petPolicies.map((p) => p.species))];
  const care = [
    ["Supervision", l.care.supervision],
    ["Sleeping arrangement", l.care.sleepingArrangement],
    ["Toilet breaks", l.care.toiletBreaks],
    ["Walks", l.care.walks],
    ["Housing type", l.care.housingType],
    ["Outdoor space", l.care.outdoorSpace],
    ["Emergency transport", l.care.emergencyTransport === null ? null : l.care.emergencyTransport ? "Available" : "Not available"],
  ].filter((c): c is [string, string] => Boolean(c[1]));
  const contact = preview && accepting ? (
    <button type="button" disabled className={buttonClass({ size: "lg" }, "w-full")}>Contact Now</button>
  ) : l.isOwn && !preview ? (
    <LinkButton href={l.status === "Closed" ? "/listings" : `/listings/${id}/edit`} size="lg" className="w-full">
      Manage your listing
    </LinkButton>
  ) : accepting ? (
    <LinkButton href={`/requests/new?listing=${id}`} size="lg" className="w-full">
      Contact Now
    </LinkButton>
  ) : (
    <div className="space-y-3">
      <p className="text-muted">This listing is not accepting new requests.</p>
      <LinkButton href={`/services?category=${encodeURIComponent(l.category)}`} className="w-full">Find another Backer</LinkButton>
    </div>
  );
  const price = rate && (
    <p>
      <span className="text-2xl font-extrabold">{formatMoney(rate.amount, rate.currency)}</span>
      <span className="text-muted"> / {rate.unit}</span>
    </p>
  );

  return (
    <div className="shell py-6 md:py-9">
      {preview && <Notice className="mb-5">Public preview. Saving and contacting are disabled for your own listing.</Notice>}
      <Link href={back} className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <ChevronLeft className="size-4" aria-hidden />Back to results
      </Link>
      {l.status !== "Listed" && (
        <Notice tone="warn" className="mb-5">
          This listing is {l.status.toLowerCase()} and does not appear in search results.
          {!l.isOwn && !accepting && (
            <div className="mt-3 space-y-3 lg:hidden">
              <p>This listing is not accepting new requests.</p>
              <LinkButton href={`/services?category=${encodeURIComponent(l.category)}`}>Find another Backer</LinkButton>
            </div>
          )}
        </Notice>
      )}
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Gallery photos={l.photos} title={l.title} />
          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-semibold text-brand">{l.category}</p>
              <h1 className="mt-1 text-[26px] leading-tight md:text-[32px]">{l.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-muted">
                <MapPin className="size-4 shrink-0 text-brand" aria-hidden />
                {l.location}
              </p>
              <Rating {...l.rating} className="mt-2" />
            </div>
            <div className="flex items-start gap-2">
              {preview && <button type="button" disabled className={buttonClass({ variant: "outline", size: "sm" })}>Save</button>}
              {!l.isOwn && <FavoriteButton key={`${id}:${l.favorite}:${Boolean(user)}`} listingId={id} initial={l.favorite} signedIn={Boolean(user)} />}
              <ShareButton listingId={id} title={l.title} />
            </div>
          </div>

          <Link href={`/backers/${l.backerId}`} className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card hover:border-brand/40">
            <Avatar name={l.backerName} />
            <span>
              <span className="block font-bold">{l.backerName}</span>
              <span className="flex items-center gap-1 text-sm text-muted">
                {l.verificationLabel && <BadgeCheck className="size-4 text-success" aria-hidden />}
                {l.verificationLabel ?? "View Backer profile"}
              </span>
            </span>
          </Link>

          <section className="mt-8">
            <h2 className="text-xl">About this service</h2>
            <p className="mt-2 whitespace-pre-line">{l.description}</p>
          </section>

          <section className="mt-8">
            <h2 className="text-xl">Service rates</h2>
            <Card className="mt-3 divide-y divide-line px-5">
              {l.rates.map((r) => (
                <div key={r.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="font-semibold">{r.label}</p>
                    {r.description && <p className="text-sm text-muted">{r.description}</p>}
                  </div>
                  <p className="text-right whitespace-nowrap">
                    <strong>{formatMoney(r.amount, r.currency)}</strong>
                    <span className="block text-sm text-muted">per {r.unit}</span>
                  </p>
                </div>
              ))}
            </Card>
          </section>

          <section className="mt-8">
            <h2 className="text-xl">Accepted pets</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {species.map((s) => {
                const bands = l.petPolicies.filter((p) => p.species === s).map((p) => p.weightBand);
                return (
                  <li key={s} className="rounded-full bg-lavender px-3.5 py-1.5 text-[15px]">
                    <strong>{s}</strong> {bands.includes(null) ? "any size" : bands.join(", ")}
                  </li>
                );
              })}
            </ul>
            {l.capacity && (
              <p className="mt-3 text-muted">
                Takes up to {l.capacity} {l.capacity === 1 ? "pet" : "pets"} at a time.
              </p>
            )}
          </section>

          {care.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl">Care conditions</h2>
              <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
                {care.map(([label, value]) => (
                  <div key={label} className="border-b border-line py-3">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="mt-8">
            <h2 className="mb-3 text-xl">Reviews</h2>
            {l.rating.count > l.reviews.length && <p className="mb-3 text-sm text-muted">Showing the latest {l.reviews.length} of {l.rating.count} reviews.</p>}
            <ReviewList reviews={l.reviews} />
          </section>
        </div>

        <aside className="hidden lg:block">
          <Card className="sticky top-24 space-y-4 p-6">
            {price}
            {contact}
            {(!l.isOwn || preview) && accepting && <p className="text-sm text-muted">Tell {l.backerName} about your dates and pets. Sending a request is free, and you pay only when you book.</p>}
          </Card>
        </aside>
      </div>
      {(accepting || l.isOwn) && <div className="sticky bottom-20 z-20 mt-8 flex items-center gap-4 rounded-2xl border border-line bg-white p-3 shadow-raised md:bottom-4 lg:hidden">
        {price && <div className="shrink-0 pl-1 [&_.text-2xl]:text-lg">{price}</div>}
        <div className="flex-1">{contact}</div>
      </div>}
    </div>
  );
}
