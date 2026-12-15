import { authed } from "@/backend/http";
import { setFavorite } from "@/backend/services/listings";

export const PUT = authed(null, ({ user, params }) => setFavorite(user, params.listingId, true));
export const DELETE = authed(null, ({ user, params }) => setFavorite(user, params.listingId, false));
