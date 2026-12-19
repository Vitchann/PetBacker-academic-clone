type Review = {
  category: string; location: string | null; startsAt: Date | string | null; endsAt: Date | string | null;
  notes: string | null; pickupRequired: boolean | null;
  pets: { id: string; name: string; species: string; breed: string | null; weightBand: string | null }[];
  target: { listingId: string; title: string; backerId: string; backerName: string } | null;
};
const instant = (value: Date | string | null) => value && new Date(value).toISOString();

/** Compare reviewed business data, independent of DTO timestamps and pet ordering. */
export function requestReview(d: Review): string {
  return JSON.stringify({
    category: d.category, location: d.location?.trim() || null,
    startsAt: instant(d.startsAt), endsAt: instant(d.endsAt), notes: d.notes?.trim() || null,
    pickupRequired: d.pickupRequired,
    pets: d.pets.map(({ id, name, species, breed, weightBand }) => ({ id, name, species, breed, weightBand })).sort((a, b) => a.id.localeCompare(b.id)),
    target: d.target && { listingId: d.target.listingId, title: d.target.title, backerId: d.target.backerId, backerName: d.target.backerName },
  });
}
