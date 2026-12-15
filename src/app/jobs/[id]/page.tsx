import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { getJob } from "@/backend/services/jobs";
import { JobResponse, JobSummary } from "@/frontend/components/jobs";
import { PageHeader, StatusBadge } from "@/frontend/components/ui";
import { loadOr404 } from "../../_lib/page";

export const metadata: Metadata = { title: "Job Summary" };

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser(`/jobs/${id}`);
  const job = await loadOr404(id, () => getJob(user, id));
  return (
    <div className="shell max-w-5xl py-7 md:py-10">
      <PageHeader title="Job Summary" back={{ href: "/jobs", label: "Jobs" }} action={<StatusBadge status={job.label} />} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <JobSummary job={job} />
        <div className="max-lg:contents lg:sticky lg:top-24">
          <JobResponse job={job} />
        </div>
      </div>
    </div>
  );
}
