import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("W2 E2E requires a local TEST_DATABASE_URL whose database name ends in _test.");
}
const verification = resolve(process.env.W2_VERIFICATION_DIR ?? "../.local/verification/stage3-w2-review/manual");
for (const suite of ["N1", "N2", "N3"]) process.env[`${suite}_VERIFICATION_DIR`] ??= verification;

export default defineConfig({
  ...base,
  workers: 1,
  fullyParallel: false,
  testMatch: /n[123]\.spec\.ts$/,
  projects: ["n1", "n2", "n3"].map((name) => ({ name, testMatch: new RegExp(`${name}\\.spec\\.ts$`), use: { viewport: { width: 1440, height: 1000 } } })),
  outputDir: resolve(verification, "test-results"),
  reporter: [["list"], ["json", { outputFile: resolve(verification, "results.json") }]],
  // Requests carry login credentials. Do not retain traces/video or publish raw reporter environment.
  use: { ...base.use, trace: "off", video: "off" },
});
