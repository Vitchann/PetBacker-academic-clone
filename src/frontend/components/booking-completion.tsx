"use client";

import clsx from "clsx";
import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { BookingDetail } from "@/backend/services/bookings";
import { api, ApiError, useAction } from "@/frontend/lib/api";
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
  const verificationRequired = useRef(false);
  const [needsCheck, setNeedsCheck] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const leave = () => { setConfirmed(false); onClose(); };

  function requireVerification(value: boolean) {
    verificationRequired.current = value;
    setNeedsCheck(value);
  }

  /** A transport error does not establish whether the closure transaction committed. Read only. */
  async function checkSavedResult(problem?: unknown): Promise<"recovered"> {
    requireVerification(true);
    let saved: BookingDetail;
    try {
      saved = await api<BookingDetail>("GET", `/bookings/${b.id}`);
      if (!saved || typeof saved.status !== "string") throw new Error("Invalid booking response");
    } catch (error) {
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) throw error;
      throw new ApiError("We could not confirm whether this booking was closed. Your draft is kept. Check the saved result before submitting again.", 0);
    }
    if (saved.status === "Closed" && saved.review) {
      requireVerification(false);
      return "recovered";
    }
    if (saved.status === "Closed") {
      throw new ApiError("The booking is closed, but its saved review could not be confirmed. Your draft is kept. Check the saved result again.", 0);
    }
    requireVerification(false);
    const message = problem instanceof Error ? `${problem.message} ` : "";
    throw new ApiError(`${message}The booking is not closed. Your draft is kept. Review the current booking and try again when ready.`, problem instanceof ApiError ? problem.status : 0, problem instanceof ApiError ? problem.fields : undefined);
  }

  function showSaved(result: "saved" | "recovered") {
    toast(result === "recovered" ? "Booking is closed. Saved review confirmed from the server." : "Booking closed. Thank you for your review!");
    setRating(0);
    setComment("");
    leave();
    router.refresh();
  }

  function submit() {
    if (submitting.current || verificationRequired.current) return;
    if (!rating) return setFields({ rating: "Choose a rating." });
    submitting.current = true;
    void run(
      async () => {
        let result: { status: string } | undefined;
        let problem: unknown;
        try {
          result = await api<{ status: string }>("POST", `/bookings/${b.id}/close`, { rating, comment });
        } catch (error) {
          // Validation/authorization failures are definite rejections. Conflict or lost responses need a read.
          if (error instanceof ApiError && [400, 401, 403, 404, 422].includes(error.status)) throw error;
          problem = error;
        }
        if (result?.status === "Closed") return "saved" as const;
        return checkSavedResult(problem);
      },
      showSaved,
    ).finally(() => { submitting.current = false; });
  }

  function check() {
    if (submitting.current) return;
    submitting.current = true;
    void run(() => checkSavedResult(), showSaved).finally(() => { submitting.current = false; });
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
          {needsCheck && <Button onClick={check} pending={pending} variant="outline" className="w-full">Check saved result</Button>}
          <Button type="submit" pending={pending} disabled={needsCheck} className="w-full">Submit review and close booking</Button>
        </form>
      )}
    </Dialog>
  );
}
