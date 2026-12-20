import "dotenv/config";
import { expect, test } from "@playwright/test";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { client, ok, uniqueEmail, uploadPetPhoto, PASSWORD } from "./helpers";

// /pets has no error file of its own, so it exercises the shared src/app/error.tsx.
test("V01: after a temporary read failure, Try again on the shared error page reloads My Pets", async ({ browser }) => {
  test.setTimeout(120_000);
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || !url.pathname.endsWith("_test")) throw new Error("Requires local test database");
  const availablePort = async () => {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    return port;
  };
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const brokenUrl = new URL(url);
  brokenUrl.port = String(await availablePort());
  brokenUrl.searchParams.set("connect_timeout", "1");
  let child: ChildProcess | undefined;
  const stop = () => {
    if (!child?.pid || child.exitCode !== null) return;
    if (process.platform === "win32") execFileSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    else child.kill("SIGTERM");
  };
  const start = async (databaseUrl: string) => {
    child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "-p", String(port)], {
      env: { ...process.env, DATABASE_URL: databaseUrl, APP_URL: origin, NEXT_TELEMETRY_DISABLED: "1" }, windowsHide: true, stdio: "ignore",
    });
    // No cookie is sent here, so the login page answers even while the database is unavailable.
    await expect.poll(async () => {
      try { return (await fetch(`${origin}/login`)).status; } catch { return 0; }
    }, { timeout: 20_000 }).toBe(200);
  };
  const context = await browser.newContext({ baseURL: origin });
  try {
    await start(url.href);
    const api = client(context.request);
    await ok(api("POST", "/auth/register", { email: uniqueEmail("recovery"), displayName: "Recovery Owner", password: PASSWORD, confirmPassword: PASSWORD }));
    await ok(api("POST", "/pets", { name: "Recovery Pet", species: "Cat", photos: [await uploadPetPhoto(api)] }));
    const page = await context.newPage();
    await page.goto("/profile");
    await expect(page.getByRole("link", { name: /My Pets/ })).toBeVisible();

    stop();
    await start(brokenUrl.href);
    await page.getByRole("link", { name: /My Pets/ }).click();
    const failure = page.getByText("This page could not be loaded");
    await expect(failure).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Add your first pet")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Prisma");

    stop();
    await start(url.href);
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.getByRole("link", { name: /Recovery Pet/ })).toBeVisible();
    await expect(failure).toHaveCount(0);
    await expect(page).toHaveURL(/\/pets$/);
  } finally {
    stop();
    await context.close();
  }
});
