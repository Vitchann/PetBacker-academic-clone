import "dotenv/config";
import { expect } from "@playwright/test";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { test, ownerDb } from "./owner-fixtures";
import { ok } from "./helpers";
import { ownerDraft, requestEvidence } from "./request-evidence";

test.afterAll(() => ownerDb.$disconnect());

test("T13: real request-read failure shows loading/error instead of empty, and retry restores list/detail", async ({ ownerSession }) => {
  const owner = await ownerSession({ register: "Request Read Recovery" });
  const { id } = await ownerDraft(owner.api);
  await ok(owner.api("POST", `/requests/${id}/submit`));
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  const origin = `http://localhost:${port}`;
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) throw new Error("Requires loopback test database");
  // Auth tables stay available. Block only request reads, observe loading, then
  // cancel the blocked SELECT in this dedicated test database to inject a real error.
  let child: ChildProcess | undefined;
  try {
    child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
      env: { ...process.env, DATABASE_URL: url.href, APP_URL: origin, NEXT_TELEMETRY_DISABLED: "1" }, windowsHide: true, stdio: "ignore",
    });
    await expect.poll(async () => { try { return (await fetch(origin + "/login")).status; } catch { return 0; } }, { timeout: 20000 }).toBe(200);
    for (const path of ["/requests", `/requests/${id}`]) {
      let release!: () => void; let locked!: () => void;
      const gate = new Promise<void>((resolve) => { release = resolve; });
      const ready = new Promise<void>((resolve) => { locked = resolve; });
      const blocker = ownerDb.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('LOCK TABLE "ServiceRequest" IN ACCESS EXCLUSIVE MODE');
        locked(); await gate;
      }, { timeout: 20000 });
      try {
        await ready;
        await owner.page.goto(origin + path, { waitUntil: "commit" });
        await expect(owner.page.getByRole("status", { name: "Loading requests", exact: true })).toBeVisible();
        await expect.poll(async () => {
          const cancelled = await ownerDb.$queryRaw<{ cancelled: boolean }[]>`SELECT pg_cancel_backend(pid) AS cancelled FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND state = 'active' AND wait_event_type = 'Lock' AND query LIKE '%ServiceRequest%' AND query LIKE 'SELECT%'`;
          return cancelled.some((row) => row.cancelled);
        }).toBe(true);
        await expect(owner.page.getByText("Requests could not be loaded", { exact: true })).toBeVisible();
        await expect(owner.page.getByRole("heading", { name: "You have no requests yet" })).toHaveCount(0);
        await expect(owner.page.locator("body")).not.toContainText("Prisma");
        await requestEvidence(owner.page, path === "/requests" ? "request-list-error-1440" : "request-detail-error-1440");
      } finally { release(); await blocker; }
      await owner.page.getByRole("button", { name: "Try again", exact: true }).click();
      if (path === "/requests") await expect(owner.page.getByTestId(`request-card-${id}`)).toBeVisible();
      else await expect(owner.page.getByRole("heading", { name: "Waiting for quotes" })).toBeVisible();
      await expect(owner.page).toHaveURL(origin + path);
    }
  } finally {
    if (child?.pid && child.exitCode === null) execFileSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
  }
});
