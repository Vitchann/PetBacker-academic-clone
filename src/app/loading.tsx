import { Skeleton } from "@/frontend/components/ui";

export default function Loading() {
  return (
    <div className="shell py-8" role="status" aria-label="Loading">
      <Skeleton className="mb-6 h-10 w-64" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, n) => (
          <Skeleton key={n} className="h-64" />
        ))}
      </div>
    </div>
  );
}
