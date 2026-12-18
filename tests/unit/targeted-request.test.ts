import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  listing: vi.fn(), request: vi.fn(), update: vi.fn(), create: vi.fn(), conversation: vi.fn(),
  lockRequest: vi.fn(), lockListing: vi.fn(), tx: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("../../src/backend/services/jobs", () => ({ matchingBackerCount: vi.fn() }));
vi.mock("../../src/backend/db", () => ({
  db: {}, tx: m.tx, lockRequest: m.lockRequest, lockListing: m.lockListing,
}));
import { createDraft, updateDraft, submitRequest } from "../../src/backend/services/requests";

const user = { id: "owner", displayName: "Owner", email: "owner@test", isBacker: false };
const input = { category: "Pet Boarding", targetListingId: "target" };
const draft = {
  request_id: "draft", target_listing_id: "target", target_listing: { listing_id: "target", backer_id: "backer" },
  status: "Draft", category: { name: "Pet Boarding" }, pets: [{ pet_id: "pet" }],
  service_location: "Ho Chi Minh City", starts_at: new Date("2099-01-01"), ends_at: new Date("2099-01-03"), pickup_required: false,
};

beforeEach(() => {
  vi.resetAllMocks();
  m.request.mockResolvedValue(draft);
  m.tx.mockImplementation((fn) => fn({
    serviceListing: { findUnique: m.listing },
    serviceRequest: { findFirst: m.request, update: m.update, create: m.create },
    pet: { count: vi.fn().mockResolvedValue(1) },
    conversation: { create: m.conversation },
  }));
});

describe("targeted request availability contract", () => {
  for (const status of ["Hidden", "Paused", "Closed", null]) {
    it.each(["POST", "PATCH", "Submit"])(`rejects %s when the locked listing is ${status}`, async (operation) => {
      m.listing.mockResolvedValue(status && { display_status: status, backer_id: "backer", category: { name: "Pet Boarding" } });
      const action = operation === "POST" ? createDraft(user, input)
        : operation === "PATCH" ? updateDraft(user, "draft", { targetListingId: null, notes: "Do not save" })
          : submitRequest(user, "draft");
      await expect(action).rejects.toMatchObject({ code: "RULE", message: "This listing is not accepting new requests." });
      expect(m.lockListing).toHaveBeenCalledWith(expect.anything(), "target");
      expect(m.lockListing.mock.invocationCallOrder[0]).toBeLessThan(m.listing.mock.invocationCallOrder[0]);
      if (operation !== "POST") expect(m.lockRequest.mock.invocationCallOrder[0]).toBeLessThan(m.lockListing.mock.invocationCallOrder[0]);
      expect(m.update).not.toHaveBeenCalled();
      expect(m.create).not.toHaveBeenCalled();
      expect(m.conversation).not.toHaveBeenCalled();
    });
  }
});
