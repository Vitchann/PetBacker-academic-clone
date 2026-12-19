"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, useAction } from "@/frontend/lib/api";
import { Button, Card, Field, Input, LinkButton, Notice } from "./ui";

const values = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
};

function AuthCard({ title, intro, children, footer }: { title: string; intro?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="shell max-w-md py-8 md:py-14">
      <Card className="p-6 sm:p-8">
        <h1 className="text-[26px]">{title}</h1>
        {intro && <p className="mt-1.5 text-muted">{intro}</p>}
        <div className="mt-6">{children}</div>
      </Card>
      {footer && <p className="mt-5 text-center text-muted">{footer}</p>}
    </div>
  );
}

export function LoginForm({ next, justReset }: { next: string; justReset: boolean }) {
  const router = useRouter();
  const { run, pending, error } = useAction();
  return (
    <AuthCard
      title="Log in"
      footer={
        <>
          New here?{" "}
          <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-brand underline">
            Create an account
          </Link>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          const body = values(e);
          run(
            () => api("POST", "/auth/login", body),
            () => {
              router.replace(next);
              router.refresh();
            },
          );
        }}
      >
        {justReset && <Notice tone="success">Your password was changed. Log in with the new one.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Email" name="email">
          <Input id="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" name="password">
          <Input id="password" type="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" pending={pending} className="w-full">
          Log in
        </Button>
        <p className="text-center">
          <Link href="/forgot-password" className="inline-block py-1.5 text-[15px] font-semibold text-brand hover:underline">
            Forgot your password?
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const { run, pending, error, fields } = useAction();
  return (
    <AuthCard
      title="Create your account"
      intro="One account lets you book care for your pets and offer your own services."
      footer={
        <>
          Already registered?{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand underline">
            Log in
          </Link>
        </>
      }
    >
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          const body = values(e);
          run(
            () => api("POST", "/auth/register", body),
            () => {
              router.replace(next);
              router.refresh();
            },
          );
        }}
      >
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        <Field label="Email" name="email" error={fields.email}>
          <Input id="email" type="email" autoComplete="email" error={fields.email} />
        </Field>
        <Field label="User name" name="displayName" error={fields.displayName} hint="Shown to the people you book with.">
          <Input id="displayName" autoComplete="name" maxLength={120} error={fields.displayName} />
        </Field>
        <Field label="Password" name="password" error={fields.password} hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" error={fields.password} />
        </Field>
        <Field label="Confirm password" name="confirmPassword" error={fields.confirmPassword}>
          <Input id="confirmPassword" type="password" autoComplete="new-password" error={fields.confirmPassword} />
        </Field>
        <Button type="submit" pending={pending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}

export function ForgotPasswordForm() {
  const { run, pending, error, fields } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <AuthCard title="Reset password" intro="Enter the email of your account to request a reset link.">
      {sent ? (
        <div className="space-y-5">
          <Notice tone="success" title="Request received">
            If that email belongs to an account, a reset link has been created. This prototype sends no email. On a local run the link is written to the server log and works for 30 minutes; the public demo does not log it.
          </Notice>
          <LinkButton href="/login" variant="outline" className="w-full">
            Back to log in
          </LinkButton>
        </div>
      ) : (
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            const body = values(e);
            run(() => api("POST", "/auth/reset-request", body), () => setSent(true));
          }}
        >
          {error && !fields.email && <Notice tone="error">{error}</Notice>}
          <Field label="Email" name="email" error={fields.email}>
            <Input id="email" type="email" autoComplete="email" error={fields.email} />
          </Field>
          <Button type="submit" pending={pending} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthCard>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const { run, pending, error, fields } = useAction();
  return (
    <AuthCard title="Choose a new password">
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          const body = { ...values(e), token };
          run(() => api("POST", "/auth/reset", body), () => router.replace("/login?reset=1"));
        }}
      >
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        <Field label="New password" name="password" error={fields.password} hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" error={fields.password} />
        </Field>
        <Field label="Confirm new password" name="confirmPassword" error={fields.confirmPassword}>
          <Input id="confirmPassword" type="password" autoComplete="new-password" error={fields.confirmPassword} />
        </Field>
        <Button type="submit" pending={pending} className="w-full">
          Save password
        </Button>
      </form>
    </AuthCard>
  );
}
