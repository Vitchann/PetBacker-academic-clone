import { describe, expect, it } from "vitest";
import { readServiceSearch, serviceReturnHref, serviceSearchHref } from "../../src/frontend/lib/service-search";

describe("service directory URLs", () => {
  it("round trips spaces, accents, ampersands, all filters and pagination", () => {
    const filters = { category: "Pet Boarding", location: "Thủ Đức & District 1", species: "Cat", weight: "1-5kg", sort: "price-desc" };
    const href = serviceSearchHref(filters, 2);
    expect(readServiceSearch(Object.fromEntries(new URL(href, "http://local").searchParams))).toEqual({ ...filters, page: 2 });
    expect(serviceReturnHref(href)).toBe(href);
  });
  it.each(["0", "-1", "1.5", "NaN", "Infinity", "9007199254740992", "oops"])("normalizes invalid page %s", (page) => {
    expect(readServiceSearch({ page }).page).toBe(1);
  });
  it("keeps form choices valid and trims location", () => {
    expect(readServiceSearch({ category: "unknown", species: "Dragon", weight: "100kg", sort: "random", location: "  Ha Noi  " }))
      .toEqual({ category: undefined, species: undefined, weight: undefined, sort: undefined, location: "Ha Noi", page: 1 });
  });
  it.each([undefined, "https://other.test/services", "//other.test/services", "/requests/new", "/services/123", "/services\\evil", "/services#evil"])("rejects non-directory return paths: %s", (value) => {
    expect(serviceReturnHref(value)).toBe("/services");
  });
  it("does not propagate unrelated/private fields or fragments", () => {
    expect(serviceReturnHref("/services?species=Cat&token=secret#extra")).toBe("/services?species=Cat");
  });
});
