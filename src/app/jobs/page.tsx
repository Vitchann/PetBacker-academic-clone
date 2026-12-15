import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { listJobs } from "@/backend/services/jobs";
import { listOwnListings } from "@/backend/services/listings";
import { JobsBoard } from "@/frontend/components/jobs";
import { LinkButton, PageHeader } from "@/frontend/components/ui";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage() {
  const user = await requirePageUser("/jobs");
  const [jobs, listings] = await Promise.all([listJobs(user), listOwnListings(user)]);
  const active = listings.some((l) => l.status !== "Closed");
  return (
    <div className="shell py-7 md:py-10">
      <PageHeader
        title="Jobs"
        action={
          active && (
            <LinkButton href="/listings" variant="outline">
              Your listings
            </LinkButton>
          )
        }
      />
      <JobsBoard jobs={jobs} hasListing={active} />
    </div>
  );
}
