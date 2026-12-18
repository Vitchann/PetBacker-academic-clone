import type { Metadata } from "next";
import { CircleHelp, HandCoins, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/backend/auth";
import { listEnquiries } from "@/backend/services/support";
import { Card, PageHeader } from "@/frontend/components/ui";
import { formatDateTime, refCode } from "@/shared/dates";

export const metadata: Metadata = { title: "Help Center" };

const KINDS = [
  { kind: "general", title: "Contact support", text: "Questions about your account, a booking or a listing.", icon: CircleHelp },
  { kind: "refund", title: "Request a refund", text: "For a booking you have paid for.", icon: HandCoins },
  { kind: "dispute", title: "Report a dispute", text: "BR-10: Owner dispute opening within 2 days after job completion.", icon: ShieldAlert },
];

export default async function SupportPage() {
  const enquiries = await listEnquiries(await requirePageUser("/support"));
  return (
    <div className="shell max-w-4xl py-7 md:py-10">
      <PageHeader title="Help Center">Submit an enquiry and keep track of what you sent.</PageHeader>
      <ul className="grid gap-4 sm:grid-cols-3">
        {KINDS.map((k) => (
          <li key={k.kind}>
            <Link href={`/support/new?kind=${k.kind}`} className="flex h-full gap-4 rounded-2xl border border-line bg-white p-5 shadow-card transition hover:border-brand/40 hover:shadow-raised sm:flex-col">
              <k.icon className="size-7 shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-bold">{k.title}</span>
                <span className="block text-sm text-muted">{k.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-9 mb-3 text-xl">Your enquiries</h2>
      <p className="mb-4 text-sm text-muted">This demo records receipt only. It does not investigate or resolve disputes, decide refund amounts, or send refunds. The two-day dispute-opening rule is not an investigation or refund deadline.</p>
      {enquiries.length ? (
        <ul className="space-y-4">
          {enquiries.map((e) => (
            <li key={e.id}>
              <Card className="p-5">
                <p className="text-sm text-muted">
                  {e.type}, {refCode("SE", e.id)}, {formatDateTime(e.createdAt)}
                </p>
                <h3 className="mt-1 text-[17px] break-words">{e.title}</h3>
                <p className="mt-1 break-words whitespace-pre-line">{e.message}</p>
                {e.attachmentRef && <img src={e.attachmentRef} alt="Attachment" className="mt-3 max-h-48 rounded-xl" />}
                {e.bookingId && (
                  <Link href={`/bookings/${e.bookingId}`} className="mt-3 inline-block font-semibold text-brand hover:underline">
                    View booking {refCode("BK", e.bookingId)}
                  </Link>
                )}
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">You have not sent any enquiries. This prototype records enquiries but has no support staff to answer them.</p>
      )}
    </div>
  );
}
