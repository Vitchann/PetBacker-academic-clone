"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { BookingDetail } from "@/backend/services/bookings";
import { api, useAction } from "@/frontend/lib/api";
import { CompleteDialog, ReviewDialog } from "./booking-completion";
import { Dialog, useToast } from "./overlays";
import { PhotoUploader } from "./photo-uploader";
import { Button, Card, Field, FieldError, LinkButton, Notice, Textarea } from "./ui";

type Open = "complete" | "close" | "cancel" | "update" | null;

export function BookingActions({ booking: b }: { booking: BookingDetail }) {
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const support = (kind: string) => `/support/new?kind=${kind}&booking=${b.id}`;
  const waiting = b.status === "Confirmed" ? (b.can.close.reason ?? b.can.complete.reason) : null;

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="mb-4 text-lg">Manage booking</h2>
      <div className="grid gap-3">
        {b.can.complete.allowed && <Button onClick={() => setOpen("complete")}>Complete job</Button>}
        {b.role === "backer" && b.status === "Completed" && <Button variant="outline" onClick={() => setOpen("complete")}>Review Pet Owner (demo)</Button>}
        {b.can.postUpdate.allowed && (
          <Button variant="outline" onClick={() => setOpen("update")}>
            Post job update
          </Button>
        )}
        {b.can.close.allowed && <Button onClick={() => setOpen("close")}>Review sitter and close booking</Button>}
        {b.conversationId && (
          <LinkButton href={`/messages/${b.conversationId}`} variant="outline">
            Message {b.role === "owner" ? b.backer.name : b.owner.name}
          </LinkButton>
        )}
        {b.can.dispute.allowed && (
          <LinkButton href={support("dispute")} variant="outline">
            Report a dispute
          </LinkButton>
        )}
        {b.can.refund.allowed && (
          <LinkButton href={support("refund")} variant="outline">
            Request a refund
          </LinkButton>
        )}
        {b.can.cancel.allowed && (
          <Button variant="danger" onClick={() => setOpen("cancel")}>
            Cancel booking
          </Button>
        )}
      </div>
      {waiting && <p className="mt-4 text-sm text-muted">{waiting}</p>}

      <CompleteDialog key={`complete-${b.id}`} b={b} open={open === "complete"} onClose={close} />
      <ReviewDialog key={`review-${b.id}`} b={b} open={open === "close"} onClose={close} />
      <CancelDialog b={b} open={open === "cancel"} onClose={close} />
      <UpdateDialog bookingId={b.id} ownerName={b.owner.name} open={open === "update"} onClose={close} />
    </Card>
  );
}

type DialogProps = { b: BookingDetail; open: boolean; onClose: () => void };

/** UC-17: the branch depends on who cancels, when, and why. */
function CancelDialog({ b, open, onClose }: DialogProps) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields, setFields } = useAction();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const sending = useRef(false);
  const isOwner = b.role === "owner";
  const needsDispute = isOwner && b.started && reason === "dispute" && !b.disputeReported;
  const options = [
    { value: "personal", label: isOwner ? "Personal reasons" : "I can no longer provide the service" },
    ...(isOwner && b.started ? [{ value: "dispute", label: "A problem or dispute with the service" }] : []),
    { value: "other", label: "Another reason" },
  ];
  let treatment = "The service has started. Services already provided remain payable.";
  if (!isOwner) treatment = "The documented refund covers services not provided and the service charge. A cancellation may lead to a review of your account.";
  else if (!b.started) treatment = "The service has not started. Any refund or deduction is decided under the cancellation policy.";
  else if (reason === "dispute") treatment = "The final refund amount is decided after the dispute is resolved.";

  return (
    <Dialog open={open} onClose={onClose} title="Cancel this booking?">
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (sending.current) return;
          const missing = { ...(!reason && { reason: "Choose a reason." }), ...(!details.trim() && { details: "Tell the other person why." }) };
          if (Object.keys(missing).length) return setFields(missing);
          sending.current = true;
          void run(
            () => api("POST", `/bookings/${b.id}/cancel`, { reason, details }),
            () => {
              toast("Booking cancelled");
              onClose();
              router.refresh();
            },
          ).finally(() => { sending.current = false; });
        }}
      >
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Reason</legend>
          {options.map((o) => (
            <label key={o.value} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="cancel-reason" value={o.value} checked={reason === o.value} onChange={() => setReason(o.value)} className="size-5 accent-brand" />
              {o.label}
            </label>
          ))}
          <FieldError name="reason" error={fields.reason} />
        </fieldset>
        {needsDispute ? (
          <>
            <Notice tone="warn" title="Report the dispute first">
              A booking in service can only be cancelled over a dispute after the dispute has been reported. Reporting it does not cancel the booking.
            </Notice>
            <LinkButton href={`/support/new?kind=dispute&booking=${b.id}`} className="w-full">
              Report a dispute
            </LinkButton>
          </>
        ) : (
          <>
            <Field label="Details" name="details" error={fields.details}>
              <Textarea id="details" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} error={fields.details} />
            </Field>
            <Notice>
              {treatment} This prototype does not calculate or send refunds.{isOwner && " You can request one from the booking page."}
            </Notice>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="quiet" onClick={onClose}>
                Keep booking
              </Button>
              <Button type="submit" variant="danger" pending={pending}>
                Cancel booking
              </Button>
            </div>
          </>
        )}
      </form>
    </Dialog>
  );
}

/** UC-32 */
export function UpdateDialog({ bookingId, ownerName, open, onClose, onPosted }: { bookingId: string; ownerName: string; open: boolean; onClose: () => void; onPosted?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const submitting = useRef(false);
  return (
    <Dialog open={open} onClose={onClose} title="Job update">
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (uploading || submitting.current) return;
          submitting.current = true;
          void run(
            () => api("POST", `/bookings/${bookingId}/updates`, { body, mediaRef: photos[0] ?? null }),
            () => {
              toast(`Update posted for ${ownerName}`);
              setBody("");
              setPhotos([]);
              onClose();
              onPosted?.();
              router.refresh();
            },
          ).finally(() => { submitting.current = false; });
        }}
      >
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        <Field label="How is the pet doing?" name="update-body" error={fields.body}>
          <Textarea id="update-body" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} error={fields.body} />
        </Field>
        <PhotoUploader id="update-photo" label="Photo" value={photos} onChange={setPhotos} onBusyChange={setUploading} max={1} error={fields.mediaRef} />
        <Button type="submit" pending={pending} disabled={uploading} className="w-full">
          Post update
        </Button>
      </form>
    </Dialog>
  );
}
