import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageUser } from "@/backend/auth";
import { getCheckout } from "@/backend/services/bookings";
import { PaymentForm, PaymentHistory } from "@/frontend/components/checkout";
import { QuotationTable } from "@/frontend/components/quotation";
import { Card, Notice, PageHeader, SummaryRow } from "@/frontend/components/ui";
import { durationLabel, formatDateTime } from "@/shared/dates";
import { loadOr404 } from "../../../_lib/page";

export const metadata: Metadata = { title: "Book and pay" };

export default async function BookPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ version?: string }> }) {
  const { id } = await params;
  const { version } = await searchParams;
  const user = await requirePageUser(`/quotations/${id}/book`);
  const c = await loadOr404(id, () => getCheckout(user, id));
  if (c.requestStatus === "Hired" && c.bookingId) redirect(`/bookings/${c.bookingId}`);
  return (
    <div className="shell max-w-5xl py-7 md:py-10">
      <PageHeader title="Book service and pay" back={{ href: `/requests/${c.requestId}`, label: "Back to quotes" }}>
        Check the charges before you book {c.backer.name}.
      </PageHeader>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="px-5 py-2 sm:px-6">
          <h2 className="pt-3 text-lg">Booking Summary</h2>
          <dl>
            <SummaryRow label="Service">
              {c.category}: {c.listing.title}
            </SummaryRow>
            <SummaryRow label="Backer">{c.backer.name}</SummaryRow>
            <SummaryRow label="Dates">
              {formatDateTime(c.startsAt)} to {formatDateTime(c.endsAt)} ({durationLabel(c.startsAt, c.endsAt)})
            </SummaryRow>
            <SummaryRow label="Location">{c.location}</SummaryRow>
            <SummaryRow label="Pets">{c.pets.map((p) => p.name).join(", ")}</SummaryRow>
            <SummaryRow label="Pet pickup service required">{c.pickupRequired ? "Yes" : "No"}</SummaryRow>
          </dl>
          <h2 className="mt-4 mb-2 text-lg">Charges · Quote v{c.version}</h2>
          {version && version !== String(c.version) && (
            <Notice tone="warn">The quote has changed. Review the new items and total before paying.</Notice>
          )}
          <div className="pb-4">
            <QuotationTable items={c.items} currency={c.currency} />
          </div>
        </Card>
        <div className="space-y-5">
          {c.requestStatus === "Submitted" ? <PaymentForm key={c.version} checkout={c} /> : <Notice tone="warn">This request was cancelled, so its quotes can no longer be booked.</Notice>}
          {c.payments.length > 0 && (
            <Card className="px-5 py-3 sm:px-6">
              <h2 className="pt-2 text-lg">Payment attempts</h2>
              <PaymentHistory payments={c.payments} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
