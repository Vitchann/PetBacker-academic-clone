import { authed } from "@/backend/http";
import { listingSchema } from "@/backend/schemas";
import { updateListing } from "@/backend/services/listings";

export const PUT = authed(listingSchema, ({ user, params, body }) => updateListing(user, params.listingId, body));
