import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { getBackerProfile } from "@/backend/services/listings";
import { ListingCard } from "@/frontend/components/discovery";
import { ReviewList } from "@/frontend/components/reviews";
import { Avatar, Card, Rating } from "@/frontend/components/ui";
import { formatDate } from "@/shared/dates";
import { loadOr404 } from "../../_lib/page";

export const metadata: Metadata = { title: "Backer profile" };

export default async function BackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = await loadOr404(id, () => getBackerProfile(id));
  return (
    <div className="shell py-7 md:py-10">
      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center md:p-8">
        <Avatar name={b.name} className="!size-20 !text-2xl" />
        <div>
          <h1 className="text-[26px] md:text-[32px]">{b.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <Rating {...b.rating} />
            {b.verificationLabel && (
              <span className="flex items-center gap-1 text-sm">
                <BadgeCheck className="size-4 text-success" aria-hidden />
                {b.verificationLabel}
              </span>
            )}
            <span className="text-sm">Member since {formatDate(b.joinedAt)}</span>
          </div>
        </div>
      </Card>
      {b.bio && (
        <section className="mt-8 max-w-3xl">
          <h2 className="text-xl">About {b.name}</h2>
          <p className="mt-2 whitespace-pre-line">{b.bio}</p>
        </section>
      )}
      <section className="mt-8">
        <h2 className="text-xl">Services</h2>
        {b.listings.length ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {b.listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-muted">No services are listed right now.</p>
        )}
      </section>
      <section className="mt-8 max-w-3xl">
        <h2 className="mb-3 text-xl">Reviews</h2>
        {b.rating.count > b.reviews.length && <p className="mb-3 text-sm text-muted">Showing the latest {b.reviews.length} of {b.rating.count} reviews.</p>}
        <ReviewList reviews={b.reviews} />
      </section>
    </div>
  );
}
