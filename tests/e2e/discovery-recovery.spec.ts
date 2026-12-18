import "dotenv/config";
import { expect, test } from "@playwright/test";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";

test("W01/W03: database failure is distinct from empty and Try again recovers with filters intact", async ({ browser }) => {
  test.setTimeout(90000);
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
  const unavailablePort = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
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
    await expect.poll(async () => {
      try { return (await fetch(`${origin}/login`)).status; } catch { return 0; }
    }, { timeout: 20000 }).toBe(200);
  };
  const context = await browser.newContext();
  const home = await context.newPage();
  const directory = await context.newPage();
  try {
    const brokenUrl = new URL(url);
    brokenUrl.port = String(unavailablePort);
    brokenUrl.searchParams.set("connect_timeout", "1");
    await start(brokenUrl.href);
    await home.goto(origin);
    await expect(home.getByText("We couldn’t load services. Please try again.")).toBeVisible();
    await expect(home.getByText("No services listed yet")).toHaveCount(0);
    await expect(home.getByRole("heading", { name: "Pet services", exact: true })).toBeVisible();
    const query = "/services?category=Pet+Boarding&location=Ho+Chi+Minh+City&species=Cat&sort=price-asc";
    await directory.goto(origin + query);
    await expect(directory.getByRole("heading", { name: "We couldn’t load this service page" })).toBeVisible();
    await expect(directory.getByText("No services match these filters")).toHaveCount(0);
    await expect(directory.locator("body")).not.toContainText("Prisma");
    stop();
    await start(url.href);
    await directory.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(directory.locator("article").first()).toBeVisible();
    expect(new URL(directory.url()).search).toBe(query.slice(query.indexOf("?")));
    await expect(directory.getByLabel("Pet type", { exact: true })).toHaveValue("Cat");
    await home.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(home.locator("article").first()).toBeVisible();
  } finally {
    stop();
    await context.close();
  }
});
