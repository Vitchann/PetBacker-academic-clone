"use client";

import clsx from "clsx";
import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { BookingDetail } from "@/backend/services/bookings";
import { api, useAction } from "@/frontend/lib/api";
import { formatDateTime } from "@/shared/dates";
import { Dialog, useToast } from "./overlays";
import { Button, Field, FieldError, Notice, Textarea } from "./ui";

type Props = { b: BookingDetail; open: boolean; onClose: () => void };

function Rating({ value, onChange, error, illustration = false }: { value: number; onChange: (rating: number) => void; error?: string; illustration?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{illustration ? "Illustration rating" : "Your rating"}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="rounded-lg p-1.5 focus-within:outline-3 focus-within:outline-brand/50">
            <input type="radio" name={illustration ? "owner-demo-rating" : "rating"} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} />
            <Star className={clsx("size-9", n <= value ? "fill-[#f5a623] text-[#f5a623]" : "text-muted/50")} aria-hidden />
          </label>
        ))}
      </div>
      <FieldError name="rating" error={error} />
    </fieldset>
  );
}

/** S18 illustration only: component state, no API call, storage or public review. */
function OwnerReviewIllustration({ ownerName, onClose }: { ownerName: string; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <div className="space-y-5">
      <Notice>Illustration only. Your rating and comment are not saved or published.</Notice>
      <p>Review your experience with {ownerName}.</p>
      <Rating value={rating} onChange={setRating} illustration />
      <Field label="Illustration comment" name="owner-demo-comment" optional>
        <Textarea id="owner-demo-comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={2000} />
      </Field>
      <Button onClick={onClose} className="w-full">Close illustration</Button>
    </div>
  );
}

/** UC-33: confirmed completion first, followed by the explicitly unsaved S18 illustration. */
export function CompleteDialog({ b, open, onClose }: Props) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error } = useAction();
  const submitting = useRef(false);
  const [completedHere, setCompletedHere] = useState(false);
  const illustration = completedHere || b.status === "Completed";
  const leave = () => { setCompletedHere(false); onClose(); };

  function finish() {
    if (submitting.current) return;
    submitting.current = true;
    void run(
      () => api("POST", `/bookings/${b.id}/complete`),
      () => {
        setCompletedHere(true);
        toast("Job marked as completed");
        router.refresh();
      },
    ).finally(() => { submitting.current = false; });
  }

  return (
    <Dialog open={open} onClose={leave} title={illustration ? "Review Pet Owner (demo)" : "Complete this job?"}>
      {illustration ? <OwnerReviewIllustration ownerName={b.owner.name} onClose={leave} /> : (
        <div className="space-y-4">
          {!b.ended && <Notice tone="warn">The booked period runs until {formatDateTime(b.endsAt)}. Only continue if the service has already finished.</Notice>}
          <p className="text-muted">This records that the service is finished. Next, you can try the Pet Owner review illustration.</p>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="quiet" onClick={leave}>Not yet</Button>
            <Button pending={pending} onClick={finish}>The service is finished</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

/** UC-15: S17 confirmation then review; the server saves closure and review atomically (P). */
export function ReviewDialog({ b, open, onClose }: Props) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields, setFields } = useAction();
  const submitting = useRef(false);
  const [confirmed, setConfirmed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const leave = () => { setConfirmed(false); onClose(); };

  function submit() {
    if (submitting.current) return;
    if (!rating) return setFields({ rating: "Choose a rating." });
    submitting.current = true;
    void run(
      () => api("POST", `/bookings/${b.id}/close`, { rating, comment }),
      () => {
        toast("Booking closed. Thank you for your review!");
        setRating(0);
        setComment("");
        leave();
        router.refresh();
      },
    ).finally(() => { submitting.current = false; });
  }

  return (
    <Dialog open={open} onClose={leave} title={confirmed ? `Review ${b.backer.name}` : "Complete and close this booking?"}>
      {!confirmed ? (
        <>
          <p className="text-muted">Confirm that the service took place, then review {b.backer.name}. The booking closes when you submit a valid review. You cannot cancel it after closure.</p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="quiet" onClick={leave}>Stop</Button>
            <Button onClick={() => setConfirmed(true)}>Confirm closure</Button>
          </div>
        </>
      ) : (
        <form noValidate className="space-y-5" onSubmit={(event) => { event.preventDefault(); submit(); }}>
          {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
          <Rating value={rating} onChange={setRating} error={fields.rating} />
          <Field label="Your review" name="comment" optional error={fields.comment}>
            <Textarea id="comment" maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} />
          </Field>
          <Button type="submit" pending={pending} className="w-full">Submit review and close booking</Button>
        </form>
      )}
    </Dialog>
  );
}
