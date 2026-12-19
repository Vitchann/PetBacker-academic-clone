import Link from "next/link";
import { SearchX } from "lucide-react";
import { searchListings } from "@/backend/services/listings";
import { ListingCard } from "@/frontend/components/discovery";
import { Card, EmptyState, LinkButton } from "@/frontend/components/ui";
import { FeaturedServicesError, HomeDiscovery } from "@/frontend/components/home-discovery";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Tell us what your pet needs", "Choose a service, dates, place and pets. Saving your request is free."],
  ["Compare quotes", "Matching Backers reply with a quotation. Read reviews and chat before you decide."],
  ["Book and stay updated", "Pay to confirm the booking, then receive photo updates during the service."],
];

export default async function Home() {
  let results: Awaited<ReturnType<typeof searchListings>> | null = null;
  try {
    results = await searchListings({});
  } catch {
    // Keep public discovery usable when the featured services cannot load.
  }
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
        <HomeDiscovery />

        <section className="mt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl md:text-3xl">Best reviewed Backers</h2>
            <Link href="/services" className="shrink-0 py-2 font-semibold text-brand hover:underline">
              See all services
            </Link>
          </div>
          {!results ? <FeaturedServicesError /> : !results.total ? (
            <div className="mt-5"><EmptyState icon={SearchX} title="No services listed yet" action={<LinkButton href="/requests/new">Make a request</LinkButton>}>Backers will appear here when services are available.</EmptyState></div>
          ) : <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.items.slice(0, 6).map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>}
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
