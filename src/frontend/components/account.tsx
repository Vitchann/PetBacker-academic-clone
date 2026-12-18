"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, useAction } from "@/frontend/lib/api";
import { GENERAL_ENQUIRY_TYPES } from "@/shared/constants";
import { formatShort, refCode } from "@/shared/dates";
import { useToast } from "./overlays";
import { PhotoUploader } from "./photo-uploader";
import { Button, Card, Field, Input, Notice, Select, Textarea } from "./ui";

/** UC-20 */
export function ProfileForm({ account }: { account: { displayName: string; email: string; isBacker: boolean; bio: string | null } }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const [displayName, setName] = useState(account.displayName);
  const [bio, setBio] = useState(account.bio ?? "");
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => api("PATCH", "/account", { displayName, bio }),
          () => {
            toast("Your profile was saved");
            router.refresh();
          },
        );
      }}
    >
      {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
      <Field label="Name" name="displayName" error={fields.displayName}>
        <Input id="displayName" maxLength={120} autoComplete="name" value={displayName} onChange={(e) => setName(e.target.value)} error={fields.displayName} />
      </Field>
      <Field label="Email" name="account-email" hint="Your email identifies your account and cannot be changed here.">
        <Input id="account-email" value={account.email} disabled />
      </Field>
      {account.isBacker && (
        <Field label="About you as a Backer" name="bio" optional error={fields.bio} hint="Shown on your public Backer profile.">
          <Textarea id="bio" rows={5} maxLength={2000} value={bio} onChange={(e) => setBio(e.target.value)} />
        </Field>
      )}
      <Button type="submit" pending={pending}>
        Save profile
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const empty = { currentPassword: "", password: "", confirmPassword: "" };
  const [form, setForm] = useState(empty);
  const input = (id: keyof typeof empty, label: string, autoComplete: string, hint?: string) => (
    <Field label={label} name={id} error={fields[id]} hint={hint}>
      <Input id={id} type="password" autoComplete={autoComplete} value={form[id]} onChange={(e) => setForm({ ...form, [id]: e.target.value })} error={fields[id]} />
    </Field>
  );
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => api("POST", "/account/password", form),
          () => {
            setForm(empty);
            toast("Password changed. Other devices were logged out.");
          },
        );
      }}
    >
      {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
      {input("currentPassword", "Current password", "current-password")}
      {input("password", "New password", "new-password", "At least 8 characters.")}
      {input("confirmPassword", "Confirm new password", "new-password")}
      <Button type="submit" pending={pending}>
        Change password
      </Button>
    </form>
  );
}

type BookingOption = { id: string; category: string; backerName: string; startsAt: Date; canDispute: boolean };
export type EnquiryKind = "general" | "refund" | "dispute";

const INTRO: Record<EnquiryKind, string> = {
  general: "Tell us what you need help with.",
  refund: "Give the reason for your refund request. This prototype records the request. It does not decide refunds or move money.",
  dispute: "BR-10: A Pet Owner may open a dispute within 2 days after job completion. This is not a deadline for investigation or receiving a refund. Reporting a dispute does not cancel the booking or decide a refund.",
};

/** UC-18, UC-19 and UC-21 */
export function EnquiryForm({ kind, bookings, bookingId: preset }: { kind: EnquiryKind; bookings: BookingOption[]; bookingId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const options = kind === "dispute" ? bookings.filter((b) => b.canDispute) : bookings;
  const [type, setType] = useState("");
  const [bookingId, setBookingId] = useState(options.some((b) => b.id === preset) ? preset! : "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const sending = useRef(false);
  const uploading = useRef(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  if (kind !== "general" && !options.length) {
    return <Notice>{kind === "dispute" ? "No booking is available for this intake. BR-10: A Pet Owner may open a dispute within 2 days after job completion." : "You have no paid bookings to request a refund for."}</Notice>;
  }
  return (
    <Card className="p-5 sm:p-6">
      <form
        noValidate
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (sending.current || uploading.current) return;
          sending.current = true;
          const common = { title, message, attachmentRef: photos[0] ?? null };
          void run(
            () => api("POST", "/enquiries", kind === "general" ? { kind, type, ...common } : { kind, bookingId, ...common }),
            () => {
              toast(kind === "refund" ? "Refund request received for consideration" : "Your enquiry was received");
              router.push("/support");
              router.refresh();
            },
          ).finally(() => { sending.current = false; });
        }}
      >
        <p className="text-muted">{INTRO[kind]}</p>
        {kind === "dispute" && <Notice>This demo records the notice without automatically calculating the two-day deadline. Receipt does not confirm eligibility or resolution.</Notice>}
        {error && !Object.keys(fields).length && <Notice tone="error">{error}</Notice>}
        {kind === "general" ? (
          <Field label="Enquiry type" name="type" error={fields.type}>
            <Select id="type" value={type} onChange={(e) => setType(e.target.value)} error={fields.type}>
              <option value="">Choose a type</option>
              {GENERAL_ENQUIRY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Booking" name="bookingId" error={fields.bookingId && "Choose one of your bookings."}>
            <Select id="bookingId" value={bookingId} onChange={(e) => setBookingId(e.target.value)} error={fields.bookingId}>
              <option value="">Choose a booking</option>
              {options.map((b) => (
                <option key={b.id} value={b.id}>
                  {refCode("BK", b.id)}: {b.category} with {b.backerName}, {formatShort(b.startsAt)}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Title" name="title" error={fields.title}>
          <Input id="title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} error={fields.title} />
        </Field>
        <Field label={kind === "general" ? "Message" : "Reason and description"} name="message" error={fields.message}>
          <Textarea id="message" rows={6} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} error={fields.message} />
        </Field>
        <PhotoUploader id="attachment" label="Screenshot or photo" value={photos} onChange={setPhotos} max={1} error={fields.attachmentRef} hint="Optional." onBusyChange={(busy) => { uploading.current = busy; setPhotoBusy(busy); }} />
        <Button type="submit" pending={pending} disabled={photoBusy} className="w-full">
          Submit
        </Button>
      </form>
    </Card>
  );
}
