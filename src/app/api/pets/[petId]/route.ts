import { authed } from "@/backend/http";
import { petSchema } from "@/backend/schemas";
import { deletePet, getPet, updatePet } from "@/backend/services/pets";

export const GET = authed(null, ({ user, params }) => getPet(user, params.petId));
export const PUT = authed(petSchema, ({ user, params, body }) => updatePet(user, params.petId, body));
export const DELETE = authed(null, ({ user, params }) => deletePet(user, params.petId));
