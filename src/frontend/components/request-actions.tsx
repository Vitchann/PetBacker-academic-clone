"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { BookingDetail } from "@/backend/services/bookings";
import type { RequestDto } from "@/backend/services/requests";
import { api, ApiError } from "@/frontend/lib/api";
import { refCode } from "@/shared/dates";
import { formatMoney } from "@/shared/money";
import { Dialog, useToast } from "./overlays";
import { Button, LinkButton, Notice } from "./ui";

/** UC-16 only. Read back an uncertain write before offering another cancellation. */
export function CancelRequestButton({ requestId, requestLabel, disabled, className }: { requestId: string; requestLabel?: string; disabled?: boolean; className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [retry, setRetry] = useState(true);
  const [unknown, setUnknown] = useState(false);
  const [destination, setDestination] = useState<{ href: string; label: string } | null>(null);

  function finished() {
    setDone(true);
    setOpen(false);
    toast("Request cancelled");
    router.refresh();
  }

  function login(error: unknown) {
    if (!(error instanceof ApiError) || error.status !== 401) return false;
    router.push(`/login?next=${encodeURIComponent(`/requests/${requestId}`)}`);
    return true;
  }

  async function verify(cause?: string) {
    setRetry(false);
    setUnknown(false);
    setDestination(null);
    try {
      const r = await api<RequestDto>("GET", `/requests/${requestId}`);
      if (r.status === "Cancelled") return finished();
      if (r.status === "Hired") {
        setMessage("This request has a paid booking. Manage cancellation from the booking instead.");
        if (r.booking) setDestination({ href: `/bookings/${r.booking.id}`, label: "View booking" });
        router.refresh();
        return;
      }
      if (r.status !== "Submitted") {
        setMessage("Only an eligible submitted request can be cancelled. Refresh the request to see its current state.");
        return;
      }
      if (r.booking) {
        // Consume the existing booking DTO, without introducing a payment/version contract.
        const b = await api<BookingDetail>("GET", `/bookings/${r.booking.id}`);
        const unresolved = b.payments.find((p) => p.status === "Pending");
        if (unresolved) {
          setMessage(`${formatMoney(unresolved.amount, unresolved.currency)} is awaiting a payment result. Check it before cancelling.`);
          setDestination({ href: `/quotations/${b.quotationId}/book`, label: "Check payment result" });
          return;
        }
        if (b.paid || b.status !== "PendingPayment") {
          setMessage("This request cannot be cancelled here. Check the booking's current state.");
          setDestination({ href: `/bookings/${b.id}`, label: "View booking" });
          return;
        }
      }
      setMessage(`${cause ? `${cause} ` : ""}The request is still open. You can try again.`);
      setRetry(true);
    } catch (error) {
      if (login(error)) return;
      if (error instanceof ApiError && error.status === 404) {
        setMessage("This request is no longer available to your account.");
        return;
      }
      setMessage("We could not confirm the current status. Check request status before trying again.");
      setUnknown(true);
    }
  }

  async function act(checkOnly = false) {
    if (busy.current || done || (!checkOnly && (!retry || disabled))) return;
    busy.current = true;
    setPending(true);
    setMessage(null);
    try {
      if (checkOnly) return await verify();
      try {
        const result = await api<{ status: string }>("POST", `/requests/${requestId}/cancel`);
        if (result?.status === "Cancelled") finished();
        else await verify();
      } catch (error) {
        if (!login(error)) await verify(error instanceof Error ? error.message : undefined);
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="danger" className={className} disabled={disabled || pending || done} onClick={() => setOpen(true)}>Cancel request</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Cancel this request?">
        <p className="mb-3 font-semibold">{requestLabel ? `${requestLabel} · ` : ""}{refCode("RQ", requestId)}</p>
        <p className="text-muted">Backers can no longer quote or message you about it. You cannot reopen a cancelled request.</p>
        {message && <Notice tone="error" className="mt-4">{message}</Notice>}
        {destination && <LinkButton href={destination.href} variant="outline" className="mt-4 w-full">{destination.label}</LinkButton>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={() => setOpen(false)}>Keep request</Button>
          {unknown || !retry ? <Button pending={pending} onClick={() => void act(true)}>Check request status</Button> : !disabled && <Button variant="danger" pending={pending} onClick={() => void act()}>Cancel request</Button>}
        </div>
      </Dialog>
    </>
  );
}
