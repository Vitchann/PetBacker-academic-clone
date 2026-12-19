import { expect, test, type Page } from "@playwright/test";
import { BOTH, PASSWORD } from "./helpers";

async function logIn(page: Page, email: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

test("UC-06: a signed-out visitor is sent to log in and comes back to the page they asked for", async ({ page }) => {
  for (const path of ["/requests", "/jobs", "/messages", "/profile"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace("%", "%")}`));
  }
  await page.goto("/messages");
  await logIn(page, BOTH);
  await expect(page).toHaveURL(/\/messages$/);
});

test("UC-06: a next address that points off the site is ignored", async ({ page }) => {
  await page.goto("/login?next=//example.com/phish");
  await logIn(page, BOTH);
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test("UC-20: one account works on the Owner screens and the Backer screens, then logging out closes both", async ({ page }) => {
  await page.goto("/login");
  await logIn(page, BOTH);
  await expect(page).toHaveURL(/\/$/);

  // Owner side, then Backer side, with the same session.
  for (const [path, heading] of [
    ["/requests", /requests/i],
    ["/pets", /pets/i],
    ["/jobs", /jobs/i],
    ["/listings", /listings/i],
    ["/messages", /messages/i],
    ["/profile", /profile|account/i],
  ] as const) {
    await page.goto(path);
    await expect(page, path).not.toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { level: 1 }).first(), path).toContainText(heading);
  }

  await page.goto("/profile");
  await page.getByRole("button", { name: "Log out" }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/requests");
  await expect(page).toHaveURL(/\/login\?next=/);
});
