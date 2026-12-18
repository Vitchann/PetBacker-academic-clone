// Every screen at four widths: no horizontal overflow, no browser errors, every image loads. Saves screenshots.
import { expect, test, type Page } from "@playwright/test";
import { BACKER, OWNER, ok, session, closeSessions } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

const WIDTHS = [[360, 740], [390, 844], [768, 1024], [1440, 900]] as const;

async function check(page: Page, shots: [name: string, path: string][], errors: string[]) {
  for (const [width, height] of WIDTHS) {
    await page.setViewportSize({ width, height });
    for (const [name, path] of shots) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows at ${width}px`).toBeLessThanOrEqual(0);
      // Scroll through so lazy images load.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) {
          scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 30));
        }
        scrollTo(0, 0);
      });
      await expect.poll(() => page.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src)), { message: `images on ${path}` }).toEqual([]);
      if (width !== 360) await page.screenshot({ path: `docs/screenshots/${width}/${name}.png`, fullPage: !name.startsWith("chat") });
    }
  }
  expect(errors).toEqual([]);
}

function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()}: ${m.text()}`));
  return errors;
}

test("visitor screens", async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watch(page);
  await page.goto("/services?category=Pet+Boarding");
  const listing = await page.getByRole("link", { name: "Happy Paws Boarding" }).getAttribute("href");
  await page.goto(listing!);
  const backer = await page.getByRole("main").getByRole("link", { name: /Linh Pham/ }).getAttribute("href");
  await check(page, [["home", "/"], ["search", "/services"], ["listing", listing!], ["backer", backer!], ["login", "/login"], ["register", "/register"], ["forgot-password", "/forgot-password"]], errors);
});

test("owner screens", async ({ browser }) => {
  test.setTimeout(400_000);
  const { page, api } = await session(browser, { email: OWNER });
  const errors = watch(page);
  const requests = await ok(api("GET", "/requests"));
  const quoted = requests.find((r: any) => r.milestone === "Receiving quotes");
  const draft = requests.find((r: any) => r.status === "Draft");
  const now = Date.now();
  const running = requests.find((r: any) => r.booking?.status === "Confirmed" && Date.parse(r.startsAt) < now);
  const closed = requests.find((r: any) => r.booking?.status === "Closed");
  await page.goto(`/requests/${quoted.id}`);
  const book = await page.getByRole("link", { name: "Book it" }).first().getAttribute("href");
  const chat = (await ok(api("GET", "/conversations")))[0];
  const pet = (await ok(api("GET", "/pets")))[0];
  await check(
    page,
    [
      ["requests", "/requests"], ["request-quotes", `/requests/${quoted.id}`], ["request-wizard", `/requests/new?draft=${draft.id}`], ["request-category", "/requests/new"], ["checkout", book!],
      ["booking-in-service", `/bookings/${running.booking.id}`], ["booking-reviewed", `/bookings/${closed.booking.id}`], ["messages", "/messages"], ["chat", `/messages/${chat.id}`],
      ["pets", "/pets"], ["pet-edit", `/pets/${pet.id}`], ["favorites", "/favorites"], ["profile", "/profile"], ["settings", "/profile/settings"], ["support", "/support"], ["support-dispute", "/support/new?kind=dispute"],
    ],
    errors,
  );
});

test("backer screens", async ({ browser }) => {
  test.setTimeout(300_000);
  const { page, api } = await session(browser, { email: BACKER });
  const errors = watch(page);
  const jobs = await ok(api("GET", "/jobs"));
  const open = jobs.find((j: any) => j.label === "Available");
  const quoted = jobs.find((j: any) => j.label === "Quote sent" && j.owner.name === "Mai Tran");
  await page.goto("/listings");
  const edit = await page.getByRole("link", { name: "Edit", exact: true }).first().getAttribute("href");
  await check(page, [["jobs", "/jobs"], ["job-summary", `/jobs/${open.requestId}`], ["job-quoted", `/jobs/${quoted.requestId}`], ["listings", "/listings"], ["listing-edit", edit!], ["listing-new", "/listings/new"]], errors);
  await page.goto("/jobs");
  await page.getByRole("button", { name: "View calendar" }).click();
  await page.screenshot({ path: "docs/screenshots/1440/jobs-calendar.png", fullPage: true });
});
