import { Skeleton } from "@/frontend/components/ui";

export default function RequestsLoading() {
  return (
    <div className="shell py-8" role="status" aria-label="Loading requests">
      <Skeleton className="mb-6 h-10 w-64" />
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-48" />)}
      </div>
    </div>
  );
}
