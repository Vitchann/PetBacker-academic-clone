"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useRef, useState } from "react";
import { api } from "@/frontend/lib/api";
import { FieldError } from "./ui";

/** Phone photos are often above the 4 MB limit, so large ones are scaled down in the browser first. */
async function shrink(file: File): Promise<File> {
  if (file.size < 1_500_000 || !file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function PhotoUploader({ id, label, value, onChange, max, error, hint, disabled = false, onBusyChange }: { id: string; label: string; value: string[]; onChange: (refs: string[]) => void; max: number; error?: string; hint?: string; disabled?: boolean; onBusyChange?: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    onBusyChange?.(true);
    setProblem(null);
    const added: string[] = [];
    try {
      for (const file of [...files].slice(0, max - value.length)) {
        const form = new FormData();
        form.append("file", await shrink(file));
        added.push((await api<{ ref: string }>("POST", "/media", form)).ref);
      }
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "The photo could not be uploaded.");
    } finally {
      if (added.length) onChange([...value, ...added]);
      setBusy(false);
      onBusyChange?.(false);
      if (input.current) input.current.value = "";
    }
  }

  const message = problem ?? error;
  return (
    <div>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-semibold">
        {label}
      </p>
      <div className="flex flex-wrap gap-3" role="group" aria-labelledby={`${id}-label`}>
        {value.map((ref, n) => (
          <div key={ref} className="relative">
            <img src={ref} alt={`${label}, photo ${n + 1}`} className="size-24 rounded-xl border border-line object-cover" />
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(value.filter((v) => v !== ref))}
              aria-label={`Remove photo ${n + 1}`}
              className="absolute -top-2.5 -right-2.5 grid size-8 place-items-center rounded-full border border-line bg-white shadow-card hover:bg-danger-soft hover:text-danger"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {value.length < max && (
          <label className="grid size-24 place-items-center rounded-xl border-2 border-dashed border-brand/40 bg-lavender/50 text-center text-xs font-semibold text-brand focus-within:outline-3 focus-within:outline-brand/50 hover:bg-lavender">
            <span className="flex flex-col items-center gap-1.5">
              {busy ? <LoaderCircle className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6" aria-hidden />}
              {busy ? "Uploading" : "Add photo"}
            </span>
            <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} disabled={busy || disabled} onChange={(e) => add(e.target.files)} className="sr-only" aria-labelledby={`${id}-label`} />
          </label>
        )}
      </div>
      {hint && !message && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      <FieldError name={id} error={message ?? undefined} />
    </div>
  );
}
