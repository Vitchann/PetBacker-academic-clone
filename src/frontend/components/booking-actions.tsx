"use client";

import clsx from "clsx";
import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BookingDetail } from "@/backend/services/bookings";
import { api, useAction } from "@/frontend/lib/api";
import { formatDateTime } from "@/shared/dates";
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

      <CompleteDialog b={b} open={open === "complete"} onClose={close} />
      <ReviewDialog b={b} open={open === "close"} onClose={close} />
      <CancelDialog b={b} open={open === "cancel"} onClose={close} />
      <UpdateDialog bookingId={b.id} ownerName={b.owner.name} open={open === "update"} onClose={close} />
    </Card>
  );
}

type DialogProps = { b: BookingDetail; open: boolean; onClose: () => void };

/** UC-33 */
function CompleteDialog({ b, open, onClose }: DialogProps) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error } = useAction();
  return (
    <Dialog open={open} onClose={onClose} title="Complete this job?">
      <div className="space-y-4">
        {!b.ended && <Notice tone="warn">The booked period runs until {formatDateTime(b.endsAt)}. Only continue if the service has already finished.</Notice>}
        <p className="text-muted">This records that the service is finished. {b.owner.name} can then close the booking and review you.</p>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={onClose}>
            Not yet
          </Button>
          <Button
            pending={pending}
            onClick={() =>
              run(
                () => api("POST", `/bookings/${b.id}/complete`),
                () => {
                  toast("Job marked as completed");
                  onClose();
                  router.refresh();
                },
              )
            }
          >
            The service is finished
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/** UC-15: confirm closure first, then write the review. Both are saved together. */
function ReviewDialog({ b, open, onClose }: DialogProps) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields, setFields } = useAction();
  const [confirmed, setConfirmed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const leave = () => {
    setConfirmed(false);
    onClose();
  };
  return (
    <Dialog open={open} onClose={leave} title={confirmed ? `Review ${b.backer.name}` : "Complete and close this booking?"}>
      {!confirmed ? (
        <>
          <p className="text-muted">Closing confirms that the service took place. You cannot cancel the booking afterwards. Next, you will rate {b.backer.name}.</p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="quiet" onClick={leave}>
              Stop
            </Button>
            <Button onClick={() => setConfirmed(true)}>Confirm closure</Button>
          </div>
        </>
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!rating) return setFields({ rating: "Choose a rating." });
            run(
              () => api("POST", `/bookings/${b.id}/close`, { rating, comment }),
              () => {
                toast("Booking closed. Thank you for your review!");
                leave();
                router.refresh();
              },
            );
          }}
        >
          {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Your rating</legend>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="rounded-lg p-1.5 focus-within:outline-3 focus-within:outline-brand/50">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} />
                  <Star className={clsx("size-9", n <= rating ? "fill-[#f5a623] text-[#f5a623]" : "text-muted/50")} aria-hidden />
                </label>
              ))}
            </div>
            <FieldError name="rating" error={fields.rating} />
          </fieldset>
          <Field label="Your review" name="comment" optional error={fields.comment}>
            <Textarea id="comment" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
          <Button type="submit" pending={pending} className="w-full">
            Submit review and close booking
          </Button>
        </form>
      )}
    </Dialog>
  );
}

/** UC-17: the branch depends on who cancels, when, and why. */
function CancelDialog({ b, open, onClose }: DialogProps) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields, setFields } = useAction();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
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
          const missing = { ...(!reason && { reason: "Choose a reason." }), ...(!details.trim() && { details: "Tell the other person why." }) };
          if (Object.keys(missing).length) return setFields(missing);
          run(
            () => api("POST", `/bookings/${b.id}/cancel`, { reason, details }),
            () => {
              toast("Booking cancelled");
              onClose();
              router.refresh();
            },
          );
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
  return (
    <Dialog open={open} onClose={onClose} title="Job update">
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => api("POST", `/bookings/${bookingId}/updates`, { body, mediaRef: photos[0] ?? null }),
            () => {
              toast(`Update posted for ${ownerName}`);
              setBody("");
              setPhotos([]);
              onClose();
              onPosted?.();
              router.refresh();
            },
          );
        }}
      >
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        <Field label="How is the pet doing?" name="update-body" error={fields.body}>
          <Textarea id="update-body" maxLength={1000} value={body} onChange={(e) => setBody(e.target.value)} error={fields.body} />
        </Field>
        <PhotoUploader id="update-photo" label="Photo" value={photos} onChange={setPhotos} max={1} error={fields.mediaRef} />
        <Button type="submit" pending={pending} className="w-full">
          Post update
        </Button>
      </form>
    </Dialog>
  );
}
