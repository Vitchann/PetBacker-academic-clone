import { authed, open } from "@/backend/http";
import { listingSchema } from "@/backend/schemas";
import { createListing, searchListings } from "@/backend/services/listings";

export const GET = open(null, ({ req }) => {
  const { page, ...filters } = Object.fromEntries(req.nextUrl.searchParams);
  return searchListings({ ...filters, page: Number(page) || 1 });
});
export const POST = authed(listingSchema, ({ user, body }) => createListing(user, body));
