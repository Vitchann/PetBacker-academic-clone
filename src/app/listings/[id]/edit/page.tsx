import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/auth";
import { getOwnListing } from "@/backend/services/listings";
import { InstantBookingForm, ListingForm } from "@/frontend/components/listing-manage";
import { PageHeader, StatusBadge } from "@/frontend/components/ui";
import { loadOr404 } from "../../../_lib/page";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/listings/${id}/edit`);
  const listing = await loadOr404(id, () => getOwnListing(user, id));
  if (listing.status === "Closed") redirect("/listings");
  return (
    <div className="shell max-w-3xl space-y-5 py-7 md:py-10">
      <PageHeader title="Edit listing" back={{ href: "/listings", label: "Your listings" }} action={<StatusBadge status={listing.status} />} />
      <InstantBookingForm listing={listing} />
      <ListingForm listing={listing} />
    </div>
  );
}
