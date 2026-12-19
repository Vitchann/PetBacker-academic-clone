import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { redirect } from "next/navigation";
import { searchListings } from "@/backend/services/listings";
import { ListingCard, SearchFilters } from "@/frontend/components/discovery";
import { EmptyState, LinkButton, PageHeader } from "@/frontend/components/ui";
import { readServiceSearch, serviceSearchHref } from "@/frontend/lib/service-search";
import { readQuery, type Query } from "../_lib/page";

export const metadata: Metadata = { title: "Find a service" };

export default async function ServicesPage({ searchParams }: { searchParams: Query }) {
  const query = await readQuery(searchParams);
  const { category, location, species, weight, sort, page } = readServiceSearch(query);
  const filters = { category, location, species, weight, sort };
  const results = await searchListings({ ...filters, page });
  const pageHref = (n: number) => serviceSearchHref(filters, n);
  if (Object.entries(filters).some(([key, value]) => (query[key] ?? "") !== (value ?? "")) || (query.page !== undefined && Number(query.page) !== results.page)) {
    redirect(pageHref(results.page));
  }
  const make = `/requests/new${category ? `?category=${encodeURIComponent(category)}` : ""}`;
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title={`${category || "Pet services"}${location ? ` in ${location}` : ""}`}>
        {results.total} {results.total === 1 ? "service" : "services"} found
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <SearchFilters filters={filters} />
        <div>
          {results.total ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.items.map((l) => (
                  <ListingCard key={l.id} listing={l} returnTo={pageHref(results.page)} />
                ))}
              </div>
              {results.pages > 1 && (
                <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
                  {results.page > 1 && (
                    <LinkButton href={pageHref(results.page - 1)} variant="outline" size="sm">
                      Previous
                    </LinkButton>
                  )}
                  <span className="text-muted">
                    Page {results.page} of {results.pages}
                  </span>
                  {results.page < results.pages && (
                    <LinkButton href={pageHref(results.page + 1)} variant="outline" size="sm">
                      Next
                    </LinkButton>
                  )}
                </nav>
              )}
            </>
          ) : (
            <EmptyState
              icon={SearchX}
              title="No services match these filters"
              action={
                <>
                  <LinkButton href="/services">Clear filters</LinkButton>
                  <LinkButton href={make} variant="outline">
                    Make a request
                  </LinkButton>
                </>
              }
            >
              Try a wider location or another pet size. You can also make a request and let Backers come to you.
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
