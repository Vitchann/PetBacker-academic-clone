import { authed } from "@/backend/http";
import { createPetSchema } from "@/backend/schemas";
import { createPet, listPets } from "@/backend/services/pets";

export const GET = authed(null, ({ user }) => listPets(user));
export const POST = authed(createPetSchema, ({ user, body }) => createPet(user, body));
