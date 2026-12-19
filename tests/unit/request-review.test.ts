import { describe, expect, it } from "vitest";
import { requestReview } from "@/shared/request-review";
const draft = { category: "Pet Boarding", location: "Hanoi", startsAt: "2027-01-01T09:00:00+07:00", endsAt: "2027-01-03T09:00:00+07:00", notes: null, pickupRequired: false, target: null, pets: [{ id: "a", name: "Miso", species: "Cat", breed: null, weightBand: "1-5kg" }, { id: "b", name: "Miu", species: "Cat", breed: null, weightBand: "1-5kg" }] };
describe("reviewed request consistency", () => {
  it("ignores ordering, timestamp representation and normalized optional whitespace", () => {
    expect(requestReview(draft)).toBe(requestReview({ ...draft, startsAt: new Date(draft.startsAt), pets: [...draft.pets].reverse(), location: " Hanoi ", notes: " " }));
  });
  it.each([{ notes: "New instruction" }, { pickupRequired: null }, { location: "HCMC" }, { endsAt: "2027-01-04T09:00:00+07:00" }, { pets: [draft.pets[0]] }, { pets: [{ ...draft.pets[0], weightBand: "5-10kg" }, draft.pets[1]] }, { target: { listingId: "target", title: "Boarding", backerId: "b1", backerName: "Backer" } }])("requires review after a business change %j", (change) => {
    expect(requestReview({ ...draft, ...change })).not.toBe(requestReview(draft));
  });
});
