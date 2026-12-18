// UC-11 matching: skills (service category), location and availability (declared capacity).

const strip = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9, ]+/g, " ").replace(/\s+/g, " ").trim();

export const CITIES = ["Ho Chi Minh City", "Hanoi", "Da Nang", "Can Tho", "Hai Phong", "Nha Trang", "Da Lat", "Hue"] as const;

const ALIASES: Record<string, string[]> = {
  "Ho Chi Minh City": ["ho chi minh", "hcm", "hcmc", "saigon", "sai gon", "thu duc"],
  Hanoi: ["hanoi", "ha noi"],
  "Da Nang": ["da nang", "danang"],
  "Can Tho": ["can tho"],
  "Hai Phong": ["hai phong", "haiphong"],
  "Nha Trang": ["nha trang"],
  "Da Lat": ["da lat", "dalat"],
  Hue: ["hue"],
};

/** The city in a free-text location, or the normalised text itself when no known city is found. */
export function cityKey(location: string): string {
  const text = strip(location);
  for (const [city, names] of Object.entries(ALIASES)) {
    if (names.some((n) => new RegExp(`(^|[ ,])${n}($|[ ,])`).test(text))) return city;
  }
  const parts = text.split(",").map((p) => p.trim()).filter((p) => p && p !== "vietnam" && p !== "viet nam");
  return parts.at(-1) ?? text;
}

export const sameCity = (a: string, b: string) => cityKey(a) === cityKey(b);

/** Search matching: a city matches listings in that city; anything narrower must appear in the listing's location. */
export function locationMatches(query: string, location: string): boolean {
  const q = strip(query);
  if (!q) return true;
  const loc = strip(location);
  if (loc.includes(q)) return true;
  if (!sameCity(query, location)) return false;
  const specific = q.split(",")[0].trim();
  const isCityOnly = cityKey(specific) === cityKey(query) && !/\d|district|quan|ward|phuong/.test(specific);
  return isCityOnly || loc.includes(specific);
}

type Policy = { species: string; weight_band: string | null };
type PetLike = { species: string; weight_band: string | null };

/** ServiceListing.supports(pet). A pet with no recorded weight is matched on species only. */
export function supports(policies: Policy[], pet: PetLike): boolean {
  return policies.some((p) => p.species === pet.species && (!p.weight_band || !pet.weight_band || p.weight_band === pet.weight_band));
}

/** Directed requests restrict the recipient, never the listing's acceptance rules. */
export function listingProblem(
  listing: { category_id: string; public_location: string; pet_policies: Policy[]; capacity: number | null },
  request: { category_id: string; service_location: string | null; pets: { pet: PetLike }[] },
): string | null {
  if (listing.category_id !== request.category_id) return "This listing does not offer the requested service.";
  if (!sameCity(listing.public_location, request.service_location ?? "")) return "Choose a listing in the requested city.";
  if (!request.pets.every(({ pet }) => supports(listing.pet_policies, pet))) return "This listing does not accept all selected pet types and weights.";
  if (listing.capacity !== null && request.pets.length > listing.capacity) return "The selected pets exceed this listing's capacity.";
  return null;
}

/** R-05: pets already booked over the period, plus the new ones, must fit the declared capacity. */
export function fitsCapacity(
  capacity: number | null,
  newPets: number,
  period: { starts_at: Date; ends_at: Date },
  bookings: { starts_at: Date; ends_at: Date; pets: number }[],
): boolean {
  if (capacity === null) return true;
  const overlapping = bookings.filter((b) => b.starts_at < period.ends_at && b.ends_at > period.starts_at);
  // Peak occupancy can only be reached at the start of the period or at the start of an overlapping booking.
  const instants = [period.starts_at, ...overlapping.map((b) => b.starts_at).filter((s) => s > period.starts_at)];
  const peak = Math.max(...instants.map((t) => overlapping.filter((b) => b.starts_at <= t && b.ends_at > t).reduce((n, b) => n + b.pets, 0)));
  return peak + newPets <= capacity;
}
