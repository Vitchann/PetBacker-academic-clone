import Link from "next/link";
import { searchListings } from "@/backend/services/listings";
import { HeroSearch, ListingCard } from "@/frontend/components/discovery";
import { Card, LinkButton } from "@/frontend/components/ui";
import { CATEGORY_ICONS } from "@/frontend/lib/category-icons";
import { CATEGORIES } from "@/shared/constants";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Tell us what your pet needs", "Choose a service, dates, place and pets. Saving your request is free."],
  ["Compare quotes", "Matching Backers reply with a quotation. Read reviews and chat before you decide."],
  ["Book and stay updated", "Pay to confirm the booking, then receive photo updates during the service."],
];

export default async function Home() {
  const { items } = await searchListings({});
  return (
    <>
      <section className="bg-lavender">
        <div className="shell grid items-center gap-x-8 pt-10 md:grid-cols-[1.15fr_1fr] md:pt-6">
          <div className="pb-6 md:pb-24">
            <h1 className="text-4xl leading-[1.1] font-extrabold md:text-5xl lg:text-[56px]">Find trusted pet care near you</h1>
            <p className="mt-4 max-w-lg text-lg text-muted">Boarding, daycare, walks and grooming from local Backers. Send one request and compare their quotes.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/requests/new" size="lg">
                Make a request
              </LinkButton>
              <LinkButton href="/listings/new" size="lg" variant="outline">
                Become a Backer
              </LinkButton>
            </div>
          </div>
          <img src="/demo/hero-golden.jpg" alt="Golden retriever looking at the camera" width={1024} height={727} className="mx-auto w-full max-w-sm self-end mix-blend-multiply md:max-w-none" />
        </div>
      </section>

      <div className="shell">
        <div className="relative z-10 -mt-6 md:-mt-14">
          <HeroSearch />
        </div>

        <section className="mt-14">
          <h2 className="text-2xl md:text-3xl">Pet services</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {CATEGORIES.map((c) => {
              const Icon = CATEGORY_ICONS[c.name];
              return (
                <li key={c.name}>
                  <Link href={`/services?category=${encodeURIComponent(c.name)}`} className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-card transition hover:border-brand/40 hover:shadow-raised sm:flex-row sm:items-center md:p-5">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lavender text-brand">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span>
                      <span className="block font-bold">{c.name}</span>
                      <span className="block text-sm text-muted">{c.blurb}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl md:text-3xl">Best reviewed Backers</h2>
            <Link href="/services" className="shrink-0 py-2 font-semibold text-brand hover:underline">
              See all services
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(0, 6).map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl md:text-3xl">How it works</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {STEPS.map(([title, text], n) => (
              <li key={title}>
                <Card className="h-full p-6">
                  <span className="text-3xl font-extrabold text-brand">{n + 1}</span>
                  <h3 className="mt-2 text-lg">{title}</h3>
                  <p className="mt-1 text-muted">{text}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14 grid overflow-hidden rounded-3xl bg-brand text-white md:grid-cols-2">
          <div className="p-7 md:p-12">
            <h2 className="text-2xl md:text-3xl">Love pets? Become a Backer</h2>
            <p className="mt-3 max-w-md">Create a listing, set your own rates and reply to requests from owners in your city. You can use the same account to book care for your own pets.</p>
            <LinkButton href="/listings/new" variant="outline" size="lg" className="mt-6">
              Create a listing
            </LinkButton>
          </div>
          <img src="/demo/westie-walk.jpg" alt="Small white dog out on a walk" loading="lazy" className="h-60 w-full object-cover md:h-full md:max-h-96" />
        </section>
      </div>
    </>
  );
}
