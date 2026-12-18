"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { OwnerPetDto } from "@/backend/services/pets";
import { api, useAction } from "@/frontend/lib/api";
import { SPECIES, WEIGHT_BANDS } from "@/shared/constants";
import { dayKey } from "@/shared/dates";
import { Dialog, useToast } from "./overlays";
import { PhotoUploader } from "./photo-uploader";
import { Button, Field, Input, Notice, Select, Textarea } from "./ui";

/** UC-08. Fields follow the Pet and PetMedia relations. */
export function PetForm({ pet, onSaved, submitLabel }: { pet?: OwnerPetDto; onSaved?: (id: string) => void; submitLabel?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { run, pending, error, fields } = useAction();
  const saving = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: pet?.name ?? "", species: pet?.species ?? "", breed: pet?.breed ?? "", weightBand: pet?.weightBand ?? "", photos: pet?.photos ?? [],
    sex: pet?.sex ?? "", birthdate: pet?.birthdate ?? "", clinic: pet?.clinic ?? "", health: pet?.health ?? "", behavior: pet?.behavior ?? "",
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const photoError = Object.entries(fields).find(([key]) => key === "photos" || key.startsWith("photos."))?.[1];
  const unhandledError = Object.keys(fields).some((key) => !["name", "species", "breed", "weightBand", "photos", "sex", "birthdate", "clinic", "health", "behavior"].includes(key.split(".")[0]));

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (saving.current || uploading) return;
        saving.current = true;
        run(
          () => api<{ id: string }>(pet ? "PUT" : "POST", pet ? `/pets/${pet.id}` : "/pets", {
            ...form, weightBand: form.weightBand || null, sex: form.sex || null, birthdate: form.birthdate || null,
          }),
          ({ id }) => {
            toast(pet ? `${form.name} was updated` : `${form.name} was added to My Pets`);
            if (onSaved) return onSaved(id);
            router.push("/pets");
            router.refresh();
          },
        ).finally(() => { saving.current = false; });
      }}
    >
      {error && (!Object.keys(fields).length || unhandledError) && <Notice tone="error">{error}</Notice>}
      <PhotoUploader id="pet-photos" label="Photos" value={form.photos} onChange={(photos) => set({ photos })} max={6} error={photoError} hint={pet ? "Photos can be left empty when editing an existing profile. JPG, PNG or WebP." : "Add 1–6 photos. JPG, PNG or WebP."} disabled={pending || uploading} onBusyChange={setUploading} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Pet name" name="pet-name" error={fields.name}>
          <Input id="pet-name" value={form.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} error={fields.name} disabled={pending} />
        </Field>
        <Field label="Pet type" name="pet-species" error={fields.species}>
          <Select id="pet-species" value={form.species} onChange={(e) => set({ species: e.target.value })} error={fields.species} disabled={pending}>
            <option value="">Choose a type</option>
            {SPECIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="Pet breed" name="pet-breed" error={fields.breed} optional>
          <Input id="pet-breed" value={form.breed} maxLength={80} onChange={(e) => set({ breed: e.target.value })} error={fields.breed} disabled={pending} />
        </Field>
        <Field label="Pet size" name="pet-weight" error={fields.weightBand} optional hint="Backers use this to check if your pet fits their home.">
          <Select id="pet-weight" value={form.weightBand} onChange={(e) => set({ weightBand: e.target.value })} error={fields.weightBand} disabled={pending}>
            <option value="">Not sure</option>
            {WEIGHT_BANDS.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </Select>
        </Field>
        <Field label="Pet gender" name="pet-sex" error={fields.sex} optional>
          <Select id="pet-sex" value={form.sex} onChange={(e) => set({ sex: e.target.value })} error={fields.sex} disabled={pending}>
            <option value="">Not specified</option>
            <option>Male</option>
            <option>Female</option>
          </Select>
        </Field>
        <Field label="Pet date of birth" name="pet-birthdate" error={fields.birthdate} optional hint="Use a date on or before today in Vietnam.">
          <Input id="pet-birthdate" type="date" max={dayKey(new Date())} value={form.birthdate} onChange={(e) => set({ birthdate: e.target.value })} error={fields.birthdate} disabled={pending} />
        </Field>
      </div>
      <fieldset className="space-y-5 border-t border-line pt-5">
        <legend className="px-1 font-semibold">Additional information (optional)</legend>
        <p className="text-sm text-muted">Only you can see these notes.</p>
        <Field label="Clinic" name="pet-clinic" error={fields.clinic} optional>
          <Input id="pet-clinic" value={form.clinic} maxLength={160} onChange={(e) => set({ clinic: e.target.value })} error={fields.clinic} disabled={pending} />
        </Field>
        <Field label="Health notes" name="pet-health" error={fields.health} optional>
          <Textarea id="pet-health" value={form.health} maxLength={1000} onChange={(e) => set({ health: e.target.value })} error={fields.health} disabled={pending} />
        </Field>
        <Field label="Behavior notes" name="pet-behavior" error={fields.behavior} optional>
          <Textarea id="pet-behavior" value={form.behavior} maxLength={1000} onChange={(e) => set({ behavior: e.target.value })} error={fields.behavior} disabled={pending} />
        </Field>
      </fieldset>
      {uploading && <p role="status" className="text-sm text-muted">Wait for photos to finish uploading before saving.</p>}
      <Button type="submit" pending={pending} disabled={uploading} className="w-full sm:w-auto">
        {submitLabel ?? "Save pet info"}
      </Button>
    </form>
  );
}

export function DeletePetButton({ pet }: { pet: OwnerPetDto }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const { run, pending, error } = useAction();
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete pet
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={`Delete ${pet.name}?`}>
        <p className="text-muted">{pet.name} will disappear from My Pets. Requests and bookings that already include {pet.name} keep their history.</p>
        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={() => setOpen(false)}>
            Keep pet
          </Button>
          <Button
            variant="danger"
            pending={pending}
            onClick={() =>
              run(
                () => api("DELETE", `/pets/${pet.id}`),
                () => {
                  toast(`${pet.name} was deleted`);
                  router.push("/pets");
                  router.refresh();
                },
              )
            }
          >
            Delete pet
          </Button>
        </div>
      </Dialog>
    </>
  );
}
