import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { ListingForm } from "@/frontend/components/listing-manage";
import { PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Create a listing" };

export default async function NewListingPage() {
  await requirePageUser("/listings/new");
  return (
    <div className="shell max-w-3xl py-7 md:py-10">
      <PageHeader title="Create a listing" back={{ href: "/listings", label: "Your listings" }} />
      <ListingForm />
    </div>
  );
}
