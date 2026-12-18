import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

const url = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) {
  throw new Error("N2 E2E requires a local TEST_DATABASE_URL ending in _test.");
}
const verification = resolve(process.env.N2_VERIFICATION_DIR ?? "../.local/verification/stage3-n2");

export default defineConfig({
  ...base,
  testMatch: /n2\.spec\.ts$/,
  projects: [{ name: "n2-chrome", use: { viewport: { width: 1440, height: 1000 } } }],
  outputDir: resolve(verification, "test-results"),
  reporter: [["list"], ["json", { outputFile: resolve(verification, "results.json") }]],
  use: { ...base.use, trace: "off", video: "off" },
});
