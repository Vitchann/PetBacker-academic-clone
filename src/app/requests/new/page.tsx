import type { Metadata } from "next";
import { CircleAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/auth";
import { getListing } from "@/backend/services/listings";
import { listPets } from "@/backend/services/pets";
import { getRequest } from "@/backend/services/requests";
import { RequestWizard } from "@/frontend/components/request-wizard";
import { EmptyState, LinkButton } from "@/frontend/components/ui";
import { CATEGORIES } from "@/shared/constants";
import { loadOr404, readQuery, type Query } from "../../_lib/page";

export const metadata: Metadata = { title: "Make a request" };

export default async function NewRequestPage({ searchParams }: { searchParams: Query }) {
  const q = await readQuery(searchParams);
  const here = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  const user = await requirePageUser(`/requests/new${here && `?${here}`}`);
  const draftId = q.draft;
  const draft = draftId ? await loadOr404(draftId, () => getRequest(user, draftId)) : null;
  if (draft && draft.status !== "Draft") redirect(`/requests/${draft.id}`);

  const listingId = draft ? draft.target?.listingId : q.listing;
  const listing = listingId ? await loadOr404(listingId, () => getListing(listingId, user)) : null;
  if (listing && (listing.isOwn || listing.status !== "Listed")) {
    return (
      <div className="shell max-w-2xl py-14">
        <EmptyState
          icon={CircleAlert}
          title={listing.isOwn ? "This is your own listing" : "This listing is not accepting requests"}
          action={<LinkButton href={`/services?category=${encodeURIComponent(listing.category)}`}>Find another Backer</LinkButton>}
        >
          {listing.isOwn ? "Choose a service from another Backer." : "This listing is not accepting new requests."}
        </EmptyState>
      </div>
    );
  }
  const preset = CATEGORIES.find((c) => c.name === q.category)?.name ?? null;
  return (
    <div className="shell py-6 md:py-10">
      <RequestWizard
        key={draft?.id ?? `new:${listing?.id ?? "general"}:${listing?.category ?? preset ?? "choose"}`}
        initialDraft={draft}
        category={listing?.category ?? preset}
        target={listing && { listingId: listing.id, title: listing.title, backerName: listing.backerName, capacity: listing.capacity, petPolicies: listing.petPolicies }}
        pets={await listPets(user)}
      />
    </div>
  );
}
