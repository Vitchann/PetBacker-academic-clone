"use client";

import clsx from "clsx";
import { CreditCard, Landmark, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Checkout, PaymentDto } from "@/backend/services/bookings";
import { api, useAction } from "@/frontend/lib/api";
import { formatDateTime } from "@/shared/dates";
import { formatMoney } from "@/shared/money";
import { Button, Card, FieldError, Notice, StatusBadge } from "./ui";

type Result = { paymentStatus: string; bookingId: string };
const METHODS = [
  { name: "Demo card", icon: CreditCard },
  { name: "Demo e-wallet", icon: Wallet },
  { name: "Demo bank transfer", icon: Landmark },
];
const OUTCOMES = [
  { value: "success", label: "Payment succeeds" },
  { value: "failure", label: "Payment fails" },
  { value: "unresolved", label: "Result stays unresolved" },
];

/** UC-14: agree to the terms, choose a method, pay, see the result, retry. */
export function PaymentForm({ checkout }: { checkout: Checkout }) {
  const router = useRouter();
  const { run, pending, error, fields, setFields } = useAction();
  const [method, setMethod] = useState("");
  const [outcome, setOutcome] = useState("success");
  const [agreed, setAgreed] = useState(false);
  const [attemptKey, setAttemptKey] = useState<string | null>(null);

  const unresolved = checkout.payments.find((p) => p.status === "Pending");
  const lastFailed = checkout.payments.at(-1)?.status === "Failed";

  const finish = (r: Result) => {
    if (r.paymentStatus === "Succeeded") router.push(`/bookings/${r.bookingId}?paid=1`);
    else router.refresh();
  };
  const reconcile = (result: "success" | "failure") => run(() => api<Result>("POST", `/payments/${unresolved!.id}/reconcile`, { outcome: result }), finish);

  if (unresolved) {
    return (
      <Card className="p-5 sm:p-6">
        <Notice tone="warn" title="Payment result not confirmed yet">
          Check the pending payment of {formatMoney(unresolved.amount, unresolved.currency)} before trying again.
          {unresolved.quotationId !== checkout.quotationId
            ? " It is for a different quote. If successful, that quote will be booked."
            : unresolved.version !== checkout.version && " If successful, the earlier version you confirmed will be booked."}
        </Notice>
        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <p className="mt-5 mb-3 text-sm text-muted">Simulated gateway: choose what the check finds.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button pending={pending} onClick={() => reconcile("success")}>
            Payment went through
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => reconcile("failure")}>
            Payment did not go through
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const missing = { ...(!method && { method: "Choose a payment method." }), ...(!agreed && { agreeTerms: "Agree to the terms before paying." }) };
        if (Object.keys(missing).length) return setFields(missing);
        // A resend after a lost response keeps its key, so the same attempt is processed once.
        const key = attemptKey ?? crypto.randomUUID();
        setAttemptKey(key);
        run(
          () => api<Result>("POST", `/quotations/${checkout.quotationId}/pay`, { attemptKey: key, method, outcome, expectedAmount: checkout.total, expectedVersion: checkout.version, agreeTerms: agreed }),
          (r) => {
            setAttemptKey(null);
            finish(r);
          },
        );
      }}
    >
      <Card className="space-y-6 p-5 sm:p-6">
        {lastFailed && !error && (
          <Notice tone="error" title="Payment failed">
            You were not charged and the booking is not confirmed. Choose a method and try again.
          </Notice>
        )}
        {error && !Object.keys(fields).length && (
          <Notice tone="error">
            {error}{" "}
            <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>Review latest charges</button>
          </Notice>
        )}

        <fieldset>
          <legend className="mb-3 text-lg font-bold">Payment method</legend>
          <div className="grid gap-2.5">
            {METHODS.map(({ name, icon: Icon }) => (
              <label key={name} className={clsx("flex min-h-14 items-center gap-3 rounded-xl border-2 px-4", method === name ? "border-brand bg-lavender/60" : "border-line hover:border-brand/40")}>
                <input type="radio" name="method" value={name} checked={method === name} onChange={() => setMethod(name)} className="size-5 accent-brand" />
                <Icon className="size-5 text-brand" aria-hidden />
                <span className="font-semibold">{name}</span>
              </label>
            ))}
          </div>
          <FieldError name="method" error={fields.method} />
        </fieldset>

        <fieldset className="rounded-xl border border-dashed border-warn/50 bg-warn-soft p-4">
          <legend className="px-1 text-sm font-bold text-warn">Simulated payment</legend>
          <p className="mb-2 text-sm">No money moves and no card details are needed. Choose the result you want to test.</p>
          {OUTCOMES.map((o) => (
            <label key={o.value} className="flex min-h-10 items-center gap-3">
              <input type="radio" name="outcome" value={o.value} checked={outcome === o.value} onChange={() => setOutcome(o.value)} className="size-5 accent-brand" />
              {o.label}
            </label>
          ))}
        </fieldset>

        <div>
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand" />
            <span>I have reviewed the charges and agree to the terms: the booking is confirmed only after payment succeeds, and later cancellations follow the conditions shown on the booking.</span>
          </label>
          <FieldError name="agreeTerms" error={fields.agreeTerms} />
        </div>

        <Button type="submit" size="lg" pending={pending} className="w-full">
          {lastFailed ? "Try again" : "Pay"} {formatMoney(checkout.total, checkout.currency)}
        </Button>
      </Card>
    </form>
  );
}

export function PaymentHistory({ payments }: { payments: PaymentDto[] }) {
  return (
    <ul className="divide-y divide-line">
      {payments.map((p, n) => (
        <li key={p.id} className="flex items-start justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="font-semibold">
              Attempt {n + 1}: {formatMoney(p.amount, p.currency)}
            </p>
            <p className="text-sm text-muted">{formatDateTime(p.createdAt)}{p.version && " · Quote v" + p.version}</p>
            {p.reference && <p className="text-xs break-all text-muted">{p.reference}</p>}
          </div>
          <StatusBadge status={p.status} />
        </li>
      ))}
    </ul>
  );
}
