import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { requirePageUser } from "@/backend/auth";
import { listFavorites } from "@/backend/services/listings";
import { FavoriteButton, ListingCard } from "@/frontend/components/discovery";
import { EmptyState, LinkButton, Notice, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "My Favorites" };

export default async function FavoritesPage() {
  const favorites = await listFavorites(await requirePageUser("/favorites"));
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader title="My Favorites" back={{ href: "/profile", label: "Profile" }} />
      {favorites.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((l) => (
            <div key={l.id} className="space-y-3">
              <ListingCard listing={l} />
              {l.status !== "Listed" && <Notice tone="warn">This listing is not accepting new requests.</Notice>}
              <FavoriteButton listingId={l.id} initial signedIn removeOnly />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={Heart} title="No favorites yet" action={<LinkButton href="/services">Browse services</LinkButton>}>
          Press Save on a service to find it here later.
        </EmptyState>
      )}
    </div>
  );
}
