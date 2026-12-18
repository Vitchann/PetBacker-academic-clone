import { expect, test } from "@playwright/test";
import { CATEGORIES } from "../../src/shared/constants";

test("W01: guest category cards and search preserve location and pet type", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.getByLabel("Location", { exact: true }).fill("Ha Noi");
    await page.getByLabel("Pet type", { exact: true }).selectOption("Cat");
    const cards = page.locator("section").filter({ has: page.getByRole("heading", { name: "Pet services", exact: true }) });
    for (const category of CATEGORIES) {
      const href = await cards.getByRole("link", { name: category.name }).getAttribute("href");
      const url = new URL(href!, "http://localhost");
      expect(Object.fromEntries(url.searchParams)).toEqual({ category: category.name, location: "Ha Noi", species: "Cat" });
    }
    await cards.getByRole("link", { name: "House Sitting" }).click();
    await expect(page).toHaveURL(/category=House\+Sitting.*location=Ha\+Noi.*species=Cat/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("House Sitting in Ha Noi");
    await page.goto("/");
    await page.getByLabel("Service", { exact: true }).selectOption("Dog Walking");
    await page.getByLabel("Location", { exact: true }).fill("District 1, Ho Chi Minh City");
    await page.getByLabel("Pet type", { exact: true }).selectOption("Dog");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/category=Dog\+Walking/);
    expect(new URL(page.url()).searchParams.get("location")).toBe("District 1, Ho Chi Minh City");
    expect(new URL(page.url()).searchParams.get("species")).toBe("Dog");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
