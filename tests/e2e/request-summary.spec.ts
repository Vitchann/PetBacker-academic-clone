import { expect } from "@playwright/test";
import { test, ownerDb } from "./owner-fixtures";
import { iso, local, ok } from "./helpers";
import { ownerDraft, requestEvidence } from "./request-evidence";

test.afterAll(() => ownerDb.$disconnect());
for (const width of [390, 768, 1440]) {
  test(`T11: each Edit returns to valid persisted Summary and submitted detail at ${width}px`, async ({ ownerSession }) => {
    const { page, api, email } = await ownerSession({ register: `Summary ${width}` });
    await page.setViewportSize({ width, height: 900 });
    const { id, pets } = await ownerDraft(api);
    await page.goto(`/requests/new?draft=${id}`);
    await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
    const next = () => page.getByRole("button", { name: "Next", exact: true }).click();
    const summary = () => expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
    await page.getByRole("button", { name: "Edit dates", exact: true }).click();
    await page.getByLabel("Start", { exact: true }).fill(local(401));
    await page.getByLabel("End", { exact: true }).fill(local(405));
    await next(); await summary();
    await expect(page.locator("dl")).toContainText("4 nights");
    await page.getByRole("button", { name: "Edit location", exact: true }).click();
    await page.getByLabel("Where do you need the service?").fill("Hanoi");
    await next(); await summary();
    await page.getByRole("button", { name: "Edit pets", exact: true }).click();
    await page.getByRole("checkbox", { name: /Summary Cat Two/ }).check();
    await next(); await summary();
    await page.getByRole("button", { name: "Edit notes", exact: true }).click();
    await page.getByLabel("Additional notes").fill("Latest summary notes");
    await next(); await summary();
    await page.getByRole("button", { name: "Edit pickup", exact: true }).click();
    await page.getByLabel("Yes, please collect my pet").check();
    await next(); await summary();
    const saved = await ok(api("GET", `/requests/${id}`));
    expect(saved).toMatchObject({ status: "Draft", location: "Hanoi", startsAt: iso(401), endsAt: iso(405), notes: "Latest summary notes", pickupRequired: true });
    expect(saved.pets.map((p: { id: string }) => p.id).sort()).toEqual(pets.map((p) => p.id).sort());
    await page.reload(); await summary();
    for (const text of ["Hanoi", "Latest summary notes", "4 nights", "All matching Backers"]) await expect(page.locator("dl")).toContainText(text);
    await requestEvidence(page, `summary-edited-${width}`);
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Request submitted" })).toBeVisible();
    await page.getByRole("link", { name: "View request" }).click();
    for (const text of ["Hanoi", "Latest summary notes", "4 nights", "Summary Cat One", "Summary Cat Two"]) await expect(page.locator("aside")).toContainText(text);
    expect(await ownerDb.serviceRequest.count({ where: { owner: { email } } })).toBe(1);
    expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ status: "Submitted", notes: saved.notes, startsAt: saved.startsAt, endsAt: saved.endsAt });
  });
}

test("T11: partial edits cannot bypass Summary validation through Back; failed save keeps edited input", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Summary Validation" });
  const { id } = await ownerDraft(api);
  await page.goto(`/requests/new?draft=${id}`);
  await page.getByRole("button", { name: "Edit dates", exact: true }).click();
  await page.getByLabel("Where do you need the service?").fill("");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByText("Enter where you need the service.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Request Summary" })).toHaveCount(0);
  await page.getByLabel("Where do you need the service?").fill("Hanoi");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Edit notes", exact: true }).click();
  await page.context().setOffline(true);
  await page.getByLabel("Additional notes").fill("Keep unsaved summary edit");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("button", { name: "Retry save" })).toBeVisible();
  await expect(page.getByLabel("Additional notes")).toHaveValue("Keep unsaved summary edit");
  await expect(page.getByRole("heading", { name: "Request Summary" })).toHaveCount(0);
  await page.context().setOffline(false);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
  expect((await ok(api("GET", `/requests/${id}`))).notes).toBe("Keep unsaved summary edit");
});

test("T11: server rejects pet archived after Summary, routes to pets and allows correction on the same draft", async ({ ownerSession }) => {
  const { page, api } = await ownerSession({ register: "Summary Archived Pet" });
  const { id, pets } = await ownerDraft(api);
  await page.goto(`/requests/new?draft=${id}`);
  await ok(api("DELETE", `/pets/${pets[0].id}`));
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Summary Cat One/ })).toHaveCount(0);
  await page.getByRole("checkbox", { name: /Summary Cat Two/ }).check();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
  expect(await ok(api("GET", `/requests/${id}`))).toMatchObject({ status: "Draft", pets: [{ id: pets[1].id }] });
});
