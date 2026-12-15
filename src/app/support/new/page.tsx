import type { Metadata } from "next";
import { requirePageUser } from "@/backend/auth";
import { listPaidBookings } from "@/backend/services/bookings";
import { EnquiryForm, type EnquiryKind } from "@/frontend/components/account";
import { PageHeader } from "@/frontend/components/ui";
import { readQuery, type Query } from "../../_lib/page";

export const metadata: Metadata = { title: "New enquiry" };

const TITLES: Record<EnquiryKind, string> = { general: "Contact support", refund: "Request a refund", dispute: "Report a dispute" };

export default async function NewEnquiryPage({ searchParams }: { searchParams: Query }) {
  const q = await readQuery(searchParams);
  const kind: EnquiryKind = q.kind === "refund" || q.kind === "dispute" ? q.kind : "general";
  const query = new URLSearchParams({ kind, ...(q.booking && { booking: q.booking }) });
  const user = await requirePageUser(`/support/new?${query}`);
  return (
    <div className="shell max-w-2xl py-7 md:py-10">
      <PageHeader title={TITLES[kind]} back={{ href: "/support", label: "Help Center" }} />
      <EnquiryForm key={kind} kind={kind} bookings={kind === "general" ? [] : await listPaidBookings(user)} bookingId={q.booking} />
    </div>
  );
}
