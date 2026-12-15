import { authed } from "@/backend/http";
import { petSchema } from "@/backend/schemas";
import { createPet, listPets } from "@/backend/services/pets";

export const GET = authed(null, ({ user }) => listPets(user));
export const POST = authed(petSchema, ({ user, body }) => createPet(user, body));
