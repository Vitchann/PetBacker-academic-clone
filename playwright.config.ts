import "dotenv/config";
import { defineConfig } from "@playwright/test";

// The suite wipes and reseeds TEST_DATABASE_URL, never DATABASE_URL.
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;
const size = (width: number, height: number) => ({ viewport: { width, height } });

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, actionTimeout: 10_000, channel: process.env.PW_CHANNEL ?? "chrome", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop-1440", use: size(1440, 900) },
    { name: "tablet-768", use: size(768, 1024), testMatch: /flow\.spec/ },
    { name: "mobile-390", use: { ...size(390, 844), hasTouch: true, isMobile: true }, testMatch: /flow\.spec/ },
  ],
  webServer: {
    command: `npx tsx tests/e2e/prepare-db.ts && npx next start -p ${PORT}`,
    url: `${baseURL}/login`,
    // Includes migration, seeding and the cold Next.js start on Windows.
    timeout: 300_000,
    reuseExistingServer: false,
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? "", APP_URL: baseURL },
  },
});
