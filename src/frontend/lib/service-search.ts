import { CATEGORIES, SPECIES, WEIGHT_BANDS } from "@/shared/constants";

export type ServiceFilters = { category?: string; location?: string; species?: string; weight?: string; sort?: string };

export function readServiceSearch(query: Record<string, string | undefined>) {
  const choice = (value: string | undefined, values: readonly string[]) => value && values.includes(value) ? value : undefined;
  const page = Number(query.page);
  return {
    category: choice(query.category, CATEGORIES.map((c) => c.name)),
    location: query.location?.trim() || undefined,
    species: choice(query.species, SPECIES),
    weight: choice(query.weight, WEIGHT_BANDS),
    sort: choice(query.sort, ["price-asc", "price-desc"]),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function serviceSearchHref(filters: ServiceFilters, page = 1) {
  const query = new URLSearchParams();
  for (const key of ["category", "location", "species", "weight", "sort"] as const) {
    if (filters[key]) query.set(key, filters[key]);
  }
  if (page > 1) query.set("page", String(page));
  return `/services${query.size ? `?${query}` : ""}`;
}

/** Only directory filters may cross the detail-page return link. */
export function serviceReturnHref(value: string | undefined) {
  if (!value || !/^\/services(?:\?|$)/.test(value) || value.includes("\\")) return "/services";
  const url = new URL(value, "http://local.invalid");
  const { page, ...filters } = readServiceSearch(Object.fromEntries(url.searchParams));
  return serviceSearchHref(filters, page);
}
