import "server-only";
import { z } from "zod";
import { DomainError } from "@/shared/errors";
import type { SessionUser } from "../auth";
import { db, tx } from "../db";
import { assertUsableRefs } from "../media";
import type { petSchema } from "../schemas";

type PetInput = z.infer<typeof petSchema>;
const include = { media: { orderBy: { uploaded_at: "asc" as const } } };

type PetRow = { pet_id: string; name: string; species: string; breed: string | null; weight_band: string | null; media: { object_ref: string }[] };
export const petDto = (p: PetRow) => ({ id: p.pet_id, name: p.name, species: p.species, breed: p.breed, weightBand: p.weight_band, photos: p.media.map((m) => m.object_ref) });
export type PetDto = ReturnType<typeof petDto>;

export async function listPets(user: SessionUser) {
  return (await db.pet.findMany({ where: { owner_id: user.id, archived_at: null }, include, orderBy: { name: "asc" } })).map(petDto);
}

export async function getPet(user: SessionUser, petId: string) {
  const pet = await db.pet.findFirst({ where: { pet_id: petId, owner_id: user.id, archived_at: null }, include });
  if (!pet) throw new DomainError("NOT_FOUND", "This pet was not found.");
  return petDto(pet);
}

const columns = (i: PetInput) => ({ name: i.name, species: i.species, breed: i.breed, weight_band: i.weightBand });
// Spaced timestamps keep the chosen photo order.
const mediaRows = (photos: string[]) => photos.map((object_ref, n) => ({ object_ref, media_type: "image", uploaded_at: new Date(Date.now() + n) }));

export async function createPet(user: SessionUser, input: PetInput) {
  if (!input.photos.length) throw new DomainError("VALIDATION", "Add at least one photo.", { photos: "Add at least one photo." });
  return tx(async (t) => {
    await assertUsableRefs(t, user, input.photos);
    const pet = await t.pet.create({ data: { owner_id: user.id, ...columns(input), media: { create: mediaRows(input.photos) } } });
    return { id: pet.pet_id };
  });
}

export async function updatePet(user: SessionUser, petId: string, input: PetInput) {
  const before = await getPet(user, petId);
  await tx(async (t) => {
    await assertUsableRefs(t, user, input.photos, before.photos);
    await t.petMedia.deleteMany({ where: { pet_id: petId } });
    await t.pet.update({ where: { pet_id: petId }, data: { ...columns(input), media: { create: mediaRows(input.photos) } } });
  });
  return { id: petId };
}

/** Table 3.6-1: a pet that appears in a request is archived, so service history survives. */
export async function deletePet(user: SessionUser, petId: string) {
  await getPet(user, petId);
  return tx(async (t) => {
    await t.requestPet.deleteMany({ where: { pet_id: petId, request: { status: "Draft" } } });
    const referenced = await t.requestPet.count({ where: { pet_id: petId } });
    if (referenced) await t.pet.update({ where: { pet_id: petId }, data: { archived_at: new Date() } });
    else await t.pet.delete({ where: { pet_id: petId } });
    return { archived: referenced > 0 };
  });
}
