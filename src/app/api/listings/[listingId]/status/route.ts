import { authed } from "@/backend/http";
import { listingStatusSchema } from "@/backend/schemas";
import { changeListingStatus } from "@/backend/services/listings";

export const POST = authed(listingStatusSchema, ({ user, params, body }) => changeListingStatus(user, params.listingId, body.action));
