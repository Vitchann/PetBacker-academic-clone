import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "../../src/app/page";
import { searchListings } from "../../src/backend/services/listings";

vi.mock("../../src/backend/services/listings", () => ({ searchListings: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

describe("public home discovery", () => {
  it("distinguishes an empty directory from a failed load", async () => {
    vi.mocked(searchListings).mockResolvedValueOnce({ total: 0, page: 1, pages: 1, items: [] });
    const empty = renderToStaticMarkup(await Home());
    expect(empty).toContain("No services listed yet");
    expect(empty).not.toContain("Try again");

    vi.mocked(searchListings).mockRejectedValueOnce(new Error("private database detail"));
    const failed = renderToStaticMarkup(await Home());
    expect(failed).toContain("Try again");
    expect(failed).not.toContain("No services listed yet");
    expect(failed).not.toContain("private database detail");
    expect(failed).toContain("Pet services");
  });
});
