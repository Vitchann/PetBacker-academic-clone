import type { ReviewDto } from "@/backend/services/listings";
import { formatDate } from "@/shared/dates";
import { Avatar, Stars } from "./ui";

export function ReviewList({ reviews }: { reviews: ReviewDto[] }) {
  if (!reviews.length) return <p className="text-muted">No reviews yet. Reviews come from owners who completed a booking.</p>;
  return (
    <ul className="divide-y divide-line">
      {reviews.map((r) => (
        <li key={r.id} className="py-4 first:pt-0">
          <div className="flex items-center gap-3">
            <Avatar name={r.author} />
            <div>
              <p className="font-semibold">{r.author}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                <Stars value={r.rating} />
                {r.service}, {formatDate(r.createdAt)}
              </p>
            </div>
          </div>
          {r.comment && <p className="mt-3 whitespace-pre-line">{r.comment}</p>}
        </li>
      ))}
    </ul>
  );
}
