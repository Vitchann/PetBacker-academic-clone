import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "../../src/frontend/lib/api";

afterEach(() => vi.unstubAllGlobals());

describe("owner mutation transport failures", () => {
  it("does not confirm favorite Save when offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api("PUT", "/favorites/listing")).rejects.toMatchObject({ status: 0, message: expect.stringContaining("try again") });
  });
  it("keeps a failed pet save's field errors available to the form", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { message: "Check photos", fields: { "photos.0": "Upload again" } } }), { status: 400 })));
    await expect(api("POST", "/pets", {})).rejects.toMatchObject({ status: 400, fields: { "photos.0": "Upload again" } });
  });
  it("never treats a failed favorite removal with a non-JSON body as success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status: 503 })));
    await expect(api("DELETE", "/favorites/listing")).rejects.toBeInstanceOf(ApiError);
  });
});
