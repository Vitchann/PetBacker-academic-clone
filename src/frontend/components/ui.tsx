import clsx from "clsx";
import { ChevronLeft, CircleAlert, CircleCheck, Info, LoaderCircle, Star, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// ── Buttons ──

const variants = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  outline: "border border-brand bg-white text-brand hover:bg-lavender",
  quiet: "text-brand hover:bg-lavender",
  success: "bg-success text-white hover:brightness-90",
  danger: "border border-danger bg-white text-danger hover:bg-danger-soft",
} as const;
const sizes = { md: "min-h-11 px-5 text-[15px]", sm: "min-h-9 px-3.5 text-sm", lg: "min-h-13 px-7 text-base" } as const;
type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export const buttonClass = ({ variant = "primary", size = "md" }: Look = {}, extra?: string) =>
  clsx(
    "inline-flex items-center justify-center gap-2 rounded-xl text-center font-semibold transition duration-200 enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55",
    variants[variant],
    sizes[size],
    extra,
  );

export function Button({ variant, size, pending, className, children, disabled, type = "button", ...rest }: ComponentProps<"button"> & Look & { pending?: boolean }) {
  return (
    <button type={type} className={buttonClass({ variant, size }, className)} disabled={disabled || pending} aria-busy={pending || undefined} {...rest}>
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ variant, size, className, ...rest }: ComponentProps<typeof Link> & Look) {
  return <Link className={buttonClass({ variant, size }, className as string)} {...rest} />;
}

// ── Form controls ──

export const controlClass = (invalid?: boolean) =>
  clsx(
    "block min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-base text-ink transition-colors duration-200 placeholder:text-muted/70 disabled:bg-canvas disabled:text-muted",
    invalid ? "border-danger" : "border-line hover:border-brand/50",
  );

export function Field({ label, name, error, hint, optional, children, className }: { label: string; name: string; error?: string; hint?: ReactNode; optional?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      <FieldError name={name} error={error} />
    </div>
  );
}

export function FieldError({ name, error }: { name: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${name}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm text-danger">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      {error}
    </p>
  );
}

type Invalid = { error?: string };
const aria = (id: string | undefined, error?: string) => ({ "aria-invalid": error ? true : undefined, "aria-describedby": error ? `${id}-error` : undefined });

export const Input = ({ error, className, id, ...p }: ComponentProps<"input"> & Invalid) => (
  <input id={id} name={id} className={clsx(controlClass(Boolean(error)), className)} {...aria(id, error)} {...p} />
);
export const Textarea = ({ error, className, id, ...p }: ComponentProps<"textarea"> & Invalid) => (
  <textarea id={id} name={id} rows={4} className={clsx(controlClass(Boolean(error)), "min-h-28", className)} {...aria(id, error)} {...p} />
);
export const Select = ({ error, className, id, ...p }: ComponentProps<"select"> & Invalid) => (
  <select id={id} name={id} className={clsx(controlClass(Boolean(error)), className)} {...aria(id, error)} {...p} />
);

// ── Surfaces ──

export const Card = ({ className, ...p }: ComponentProps<"div">) => <div className={clsx("rounded-2xl border border-line bg-white shadow-card", className)} {...p} />;

const notices = {
  info: { icon: Info, look: "border-lavender-deep bg-lavender text-ink" },
  error: { icon: CircleAlert, look: "border-danger/25 bg-danger-soft text-danger" },
  success: { icon: CircleCheck, look: "border-success/25 bg-success-soft text-success" },
  warn: { icon: CircleAlert, look: "border-warn/25 bg-warn-soft text-warn" },
} as const;

export function Notice({ tone = "info", title, children, className }: { tone?: keyof typeof notices; title?: string; children?: ReactNode; className?: string }) {
  const { icon: Icon, look } = notices[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={clsx("flex gap-3 rounded-xl border p-3.5 text-[15px]", look, className)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid size-14 place-items-center rounded-full bg-lavender text-brand">
        <Icon className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg">{title}</h2>
      {children && <p className="mt-1.5 max-w-md text-muted">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </Card>
  );
}

const statusTones: Record<string, string> = {
  green: "bg-success-soft text-success",
  purple: "bg-lavender text-brand-dark",
  amber: "bg-warn-soft text-warn",
  red: "bg-danger-soft text-danger",
  grey: "bg-[#efedf2] text-muted",
};
const toneOf: Record<string, keyof typeof statusTones> = {
  Preparing: "grey", Open: "purple", "Receiving quotes": "amber", Hired: "green", Cancelled: "red",
  "Awaiting payment": "amber", Scheduled: "purple", "In service": "green", Completed: "amber", Reviewed: "grey", Closed: "grey",
  Listed: "green", Paused: "amber", Hidden: "grey",
  Available: "purple", Interested: "amber", "Quote sent": "amber", "Hired another Backer": "grey",
  Pending: "amber", Succeeded: "green", Failed: "red", Accepted: "green", Sent: "purple",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return <span className={clsx("inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[13px] leading-none font-semibold whitespace-nowrap", statusTones[toneOf[status] ?? "grey"], className)}>{status}</span>;
}

// ── Small pieces ──

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={clsx("grid size-11 shrink-0 place-items-center rounded-full bg-lavender-deep text-sm font-bold text-brand-dark", className)}>
      {initials}
    </span>
  );
}

export function Rating({ average, count, className }: { average: number; count: number; className?: string }) {
  if (!count) return <span className={clsx("text-sm text-muted", className)}>No reviews yet</span>;
  return (
    <span className={clsx("inline-flex items-center gap-1 text-sm whitespace-nowrap", className)}>
      <Star className="size-4 fill-[#f5a623] text-[#f5a623]" aria-hidden />
      <strong>{average.toFixed(1)}</strong>
      <span className="text-muted">({count}<span className="sr-only"> {count === 1 ? "review" : "reviews"}</span>)</span>
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={clsx("size-4", n <= value ? "fill-[#f5a623] text-[#f5a623]" : "text-line")} aria-hidden />
      ))}
    </span>
  );
}

export function PageHeader({ title, children, back, action }: { title: ReactNode; children?: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight md:text-[32px]">{title}</h1>
          {children && <div className="mt-1.5 text-muted">{children}</div>}
        </div>
        {action}
      </div>
    </header>
  );
}

/** Label/value rows in the style of the surveyed Request and Job Summary screens. */
export function SummaryRow({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-3.5 last:border-0">
      <div className="min-w-0">
        <dt className="text-sm font-semibold text-muted">{label}</dt>
        <dd className="mt-0.5 break-words whitespace-pre-line">{children}</dd>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-2xl bg-lavender", className)} />;
}

export function PetPhoto({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  return src ? (
    <img src={src} alt={name} className={clsx("shrink-0 object-cover", className)} />
  ) : (
    <span aria-hidden className={clsx("grid shrink-0 place-items-center bg-lavender text-xl font-bold text-brand", className)}>
      {name[0]?.toUpperCase()}
    </span>
  );
}
