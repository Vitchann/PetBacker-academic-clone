import type { Metadata } from "next";
import { Store } from "lucide-react";
import { requirePageUser } from "@/backend/auth";
import { listOwnListings } from "@/backend/services/listings";
import { OwnListingCard } from "@/frontend/components/listing-manage";
import { EmptyState, LinkButton, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Your listings" };

export default async function ListingsPage() {
  const listings = await listOwnListings(await requirePageUser("/listings"));
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="Your listings" back={{ href: "/profile", label: "Profile" }} action={listings.length > 0 && <LinkButton href="/listings/new">Create a listing</LinkButton>} />
      {listings.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <OwnListingCard key={l.id} listing={l} />
          ))}
        </div>
      ) : (
        <EmptyState icon={Store} title="Become a Backer" action={<LinkButton href="/listings/new">Create a listing</LinkButton>}>
          Describe your service, set your rates and start receiving jobs.
        </EmptyState>
      )}
    </div>
  );
}
