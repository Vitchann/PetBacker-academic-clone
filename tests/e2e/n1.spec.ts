// Stage 3 N1 website verification. These results are independent of the Stage 2 survey.
import { PrismaClient } from "@prisma/client";
import { expect, test as base, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { BACKER, OWNER, ok, session } from "./helpers";

const testUrl = new URL(process.env.TEST_DATABASE_URL ?? "postgresql://invalid/invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(testUrl.hostname) || !testUrl.pathname.endsWith("_test")) {
  throw new Error("N1 fixtures may only use a local database ending in _test.");
}
const db = new PrismaClient({ datasourceUrl: testUrl.href });
const evidence = resolve(process.env.N1_VERIFICATION_DIR ?? "../.local/verification/stage3-n1");
type Actor = Awaited<ReturnType<typeof session>>;
type Participants = { owner: Actor; backer: Actor; outsider: Actor; otherBacker: Actor; bookingId: string; conversationId: string; requestId: string; competingId: string };

const test = base.extend<{ n1: Participants }>({
  n1: async ({ browser }, provide) => {
    const actors = await Promise.all([OWNER, BACKER, "sam@petcare.test", "bao@petcare.test"].map((email) => session(browser, { email })));
    try {
      const [owner, backer, outsider, otherBacker] = actors;
      const booking = await db.booking.findFirstOrThrow({
        where: { status: "Confirmed", starts_at: { lte: new Date() }, ends_at: { gt: new Date() }, request: { owner: { email: OWNER } }, quotation: { listing: { backer: { user: { email: BACKER } } } } },
        include: { request: { include: { conversations: true } }, quotation: { include: { listing: true } } },
      });
      const conversation = booking.request.conversations.find((c) => c.backer_id === booking.quotation.listing.backer_id)!;
      const other = await db.user.findUniqueOrThrow({ where: { email: otherBacker.email } });
      // A competing Backer may discuss this same request, but must never see the hired Backer's care updates.
      const competing = await db.conversation.upsert({
        where: { request_id_backer_id: { request_id: booking.request_id, backer_id: other.user_id } },
        create: { request_id: booking.request_id, backer_id: other.user_id }, update: {},
      });
      await provide({ owner, backer, outsider, otherBacker, bookingId: booking.booking_id, conversationId: conversation.conversation_id, requestId: booking.request_id, competingId: competing.conversation_id });
    } finally {
      await Promise.all(actors.map((actor) => actor.page.context().close()));
    }
  },
});
test.afterAll(() => db.$disconnect());

const marker = (label: string) => `N1 ${label} ${crypto.randomUUID()}`;
const threadPath = (id: string) => `/conversations/${id}/messages`;
const updatesPath = (id: string) => `/bookings/${id}/updates`;
const log = (page: Page) => page.getByRole("log", { name: "Messages" });
async function shot(page: Page, info: TestInfo, name: string) {
  const file = resolve(evidence, name);
  await page.screenshot({ path: file, fullPage: true });
  await info.attach(name, { path: file, contentType: "image/png" });
}
async function upload(actor: Actor) {
  const response = await actor.api.request.post("/api/media", { multipart: { file: { name: "care.jpg", mimeType: "image/jpeg", buffer: await readFile("public/demo/cat-nap.jpg") } } });
  expect(response.status()).toBe(200);
  return (await response.json()).data.ref as string;
}

test("UC-13: two sessions exchange messages, preserve separate identical sends and reload without duplicates", async ({ n1 }, info) => {
  const { owner, backer, conversationId, requestId } = n1;
  const data = await ok(owner.api("GET", threadPath(conversationId)));
  expect(data.conversation.requestId).toBe(requestId);
  expect(data.conversation.backerId).toBe((await db.user.findUniqueOrThrow({ where: { email: BACKER } })).user_id);
  await Promise.all([owner.page.goto(`/messages/${conversationId}`), backer.page.goto(`/messages/${conversationId}`)]);
  const text = marker("separate identical sends");
  for (let count = 1; count <= 2; count++) {
    await owner.page.getByRole("textbox", { name: "Message", exact: true }).fill(text);
    await owner.page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(log(owner.page).getByText(text, { exact: true })).toHaveCount(count);
  }
  await expect(log(backer.page).getByText(text, { exact: true })).toHaveCount(2, { timeout: 15000 });
  const reply = marker("backer reply");
  await backer.page.getByRole("textbox", { name: "Message", exact: true }).fill(reply);
  await backer.page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(log(owner.page).getByText(reply, { exact: true })).toBeVisible({ timeout: 15000 });
  await Promise.all([owner.page.reload(), backer.page.reload()]);
  for (const actor of [owner, backer]) await expect(log(actor.page).getByText(text, { exact: true })).toHaveCount(2);
  const stored = await db.message.findMany({ where: { conversation_id: conversationId, body: text } });
  expect(stored).toHaveLength(2);
  expect(new Set(stored.map((m) => m.message_id)).size).toBe(2);
  await shot(owner.page, info, "uc13-owner-thread.png");
  await shot(backer.page, info, "uc13-backer-thread.png");
});

test("UC-13: repeated submits during one in-flight send create only one message", async ({ n1 }) => {
  const { owner, conversationId } = n1;
  const page = owner.page;
  await page.goto(`/messages/${conversationId}`);
  const text = marker("one in-flight send");
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  await field.fill(text);
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let posts = 0;
  await page.route(`**/api${threadPath(conversationId)}`, async (route) => {
    if (route.request().method() === "POST") { posts++; await gate; }
    await route.continue();
  });
  try {
    await field.evaluate((textarea) => {
      const form = textarea.closest("form")!;
      form.requestSubmit();
      form.requestSubmit();
    });
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeDisabled();
    await page.waitForTimeout(300); // Both synthetic submissions share a pending server response.
    expect(posts).toBe(1);
    release();
    await expect(log(page).getByText(text, { exact: true })).toHaveCount(1);
    expect(await db.message.count({ where: { conversation_id: conversationId, body: text } })).toBe(1);
  } finally { release(); }
});

test("UC-13: conversation list receives new previews without a manual reload", async ({ n1 }, info) => {
  const { owner, backer, conversationId } = n1;
  await backer.page.goto("/messages");
  const text = marker("live conversation preview");
  await ok(owner.api("POST", threadPath(conversationId), { body: text }));
  const row = backer.page.locator(`a[href="/messages/${conversationId}"]`);
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(text, { timeout: 12000 });
  await shot(backer.page, info, "uc13-live-list.png");
});

test("UC-13: a late polling snapshot cannot remove a newly sent message", async ({ n1 }) => {
  const { owner, conversationId } = n1;
  const page = owner.page;
  await page.goto(`/messages/${conversationId}`);
  let release!: () => void;
  let captured!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  const ready = new Promise<void>((done) => { captured = done; });
  let intercepted = false;
  const routeUrl = `**/api${threadPath(conversationId)}`;
  await page.route(routeUrl, async (route) => {
    if (route.request().method() !== "GET" || intercepted) return route.continue();
    intercepted = true;
    const old = await route.fetch();
    captured();
    await gate;
    await route.fulfill({ response: old });
  });
  try {
    await ready;
    const text = marker("late snapshot");
    await page.getByRole("textbox", { name: "Message", exact: true }).fill(text);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(log(page).getByText(text, { exact: true })).toBeVisible();
    const oldResponse = page.waitForResponse((res) => res.url().endsWith(`/api${threadPath(conversationId)}`) && res.request().method() === "GET");
    release();
    await (await oldResponse).finished();
    // Give the deliberately delayed response a render turn, before the next four-second poll can mask the bug.
    await page.waitForTimeout(200);
    expect(await log(page).getByText(text, { exact: true }).count()).toBe(1);
  } finally { release(); await page.unroute(routeUrl); }
});

test("UC-13: HTTP and network send failures retain the draft, show an error and persist nothing", async ({ n1 }, info) => {
  const { owner, conversationId } = n1;
  await owner.page.goto(`/messages/${conversationId}`);
  const text = marker("failed draft");
  const field = owner.page.getByRole("textbox", { name: "Message", exact: true });
  const routeUrl = `**/api${threadPath(conversationId)}`;
  for (const failure of ["http", "network"]) {
    await owner.page.route(routeUrl, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      if (failure === "network") return route.abort("failed");
      return route.fulfill({ status: 503, json: { error: { message: "N1 simulated send failure" } } });
    });
    await field.fill(text);
    await owner.page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(owner.page.getByRole("region", { name: "Conversation with Linh Pham" }).getByRole("alert")).toContainText(failure === "http" ? "N1 simulated send failure" : "could not reach the server");
    await expect(field).toHaveValue(text);
    await expect(log(owner.page).getByText(text, { exact: true })).toHaveCount(0);
    expect(await db.message.count({ where: { conversation_id: conversationId, body: text } })).toBe(0);
    await shot(owner.page, info, `uc13-send-${failure}-failure.png`);
    await owner.page.unroute(routeUrl);
  }
  await owner.page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(log(owner.page).getByText(text, { exact: true })).toHaveCount(1);
  expect(await db.message.count({ where: { conversation_id: conversationId, body: text } })).toBe(1);
  for (const body of [" ", "x".repeat(4001)]) expect((await owner.api("POST", threadPath(conversationId), { body })).status).toBe(400);
});

test("UC-13/32: outsiders and a competing Backer cannot read or write the hired conversation or booking", async ({ n1, request }, info) => {
  const { owner, backer, outsider, otherBacker, bookingId, conversationId, competingId } = n1;
  const body = marker("private update");
  const ref = await upload(backer);
  await ok(backer.api("POST", updatesPath(bookingId), { body, mediaRef: ref }));
  for (const actor of [owner, backer]) {
    expect((await actor.api("GET", `/bookings/${bookingId}`)).status).toBe(200);
    const photo = await actor.api.request.get(ref);
    expect(photo.status()).toBe(200);
    expect(photo.headers()["content-type"]).toBe("image/jpeg");
  }
  for (const actor of [outsider, otherBacker]) {
    expect((await actor.api("GET", threadPath(conversationId))).status).toBe(404);
    expect((await actor.api("POST", threadPath(conversationId), { body: "intrusion" })).status).toBe(404);
    expect((await actor.api("GET", `/bookings/${bookingId}`)).status).toBe(404);
    expect((await actor.api("POST", updatesPath(bookingId), { body: "intrusion" })).status).toBe(404);
    expect((await actor.api.request.get(ref)).status()).toBe(404);
    await actor.page.goto(`/messages/${conversationId}`);
    await expect(actor.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
    await actor.page.goto(`/bookings/${bookingId}`);
    await expect(actor.page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
  }
  expect((await request.get(ref)).status()).toBe(404);
  expect((await request.get(`/api/bookings/${bookingId}`)).status()).toBe(401);
  expect((await request.get(`/api${threadPath(conversationId)}`)).status()).toBe(401);
  expect((await request.post(`/api${threadPath(conversationId)}`, { data: { body: "anonymous" } })).status()).toBe(401);
  expect((await request.post(`/api${updatesPath(bookingId)}`, { data: { body: "anonymous" } })).status()).toBe(401);
  expect((await owner.api("POST", updatesPath(bookingId), { body: "owner cannot post" })).status).toBe(403);
  const competing = await ok(otherBacker.api("GET", threadPath(competingId)));
  expect(competing.conversation.bookingId).toBeNull();
  expect(competing.entries.filter((entry: { kind: string }) => entry.kind === "update")).toEqual([]);
  await ok(otherBacker.api("POST", threadPath(competingId), { body: "separate conversation" }));
  await shot(otherBacker.page, info, "uc32-other-backer-denied.png");
});

test("UC-32: Backer posts a real photo from booking and chat; Owner sees it after reload and polling", async ({ n1 }, info) => {
  const { owner, backer, bookingId, conversationId } = n1;
  await Promise.all([owner.page.goto(`/messages/${conversationId}`), backer.page.goto(`/bookings/${bookingId}`)]);
  const body = marker("booking photo update");
  await backer.page.getByRole("button", { name: "Post job update", exact: true }).click();
  await backer.page.getByLabel("How is the pet doing?").fill(body);
  await backer.page.getByRole("dialog").locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
  await expect(backer.page.getByRole("dialog").locator("img")).toHaveCount(1);
  await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
  await expect(backer.page.getByRole("dialog")).toHaveCount(0);
  await expect(backer.page.getByText(body, { exact: true })).toBeVisible();
  await expect(log(owner.page).getByText(body, { exact: true })).toBeVisible({ timeout: 15000 });
  const saved = await db.careUpdate.findFirstOrThrow({ where: { booking_id: bookingId, body } });
  expect(saved.media_ref).toMatch(/^\/api\/media\/[0-9a-f-]+$/);
  const media = await db.mediaObject.findUniqueOrThrow({ where: { media_id: saved.media_ref!.split("/").pop() } });
  expect(Buffer.from(media.bytes).equals(await readFile("public/demo/cat-nap.jpg"))).toBe(true);
  await owner.page.goto(`/bookings/${bookingId}`);
  await owner.page.reload();
  const card = owner.page.getByRole("listitem").filter({ hasText: body });
  await expect(card).toHaveCount(1);
  expect(await card.locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(owner.page.getByRole("button", { name: "Post job update", exact: true })).toHaveCount(0);
  await shot(owner.page, info, "uc32-owner-booking-photo.png");
  await backer.page.goto(`/messages/${conversationId}`);
  await backer.page.getByRole("button", { name: "Job update", exact: true }).click();
  const chatBody = marker("chat photo update");
  await backer.page.getByLabel("How is the pet doing?").fill(chatBody);
  await backer.page.getByRole("dialog").locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
  await expect(backer.page.getByRole("dialog").locator("img")).toHaveCount(1);
  await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
  await expect(log(backer.page).getByText(chatBody, { exact: true })).toBeVisible();
  await owner.page.goto(`/messages/${conversationId}`);
  await owner.page.reload();
  await expect(log(owner.page).getByText(chatBody, { exact: true })).toHaveCount(1);
  await shot(owner.page, info, "uc32-owner-chat-photo.png");
});

test("UC-32: cannot submit while its photo is still uploading", async ({ n1 }, info) => {
  const { backer, bookingId } = n1;
  await backer.page.goto(`/bookings/${bookingId}`);
  await backer.page.getByRole("button", { name: "Post job update", exact: true }).click();
  const body = marker("held photo upload");
  await backer.page.getByLabel("How is the pet doing?").fill(body);
  let release!: () => void;
  let captured!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  const ready = new Promise<void>((done) => { captured = done; });
  await backer.page.route("**/api/media", async (route) => { captured(); await gate; await route.continue(); });
  try {
    await backer.page.getByRole("dialog").locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
    await ready;
    await expect(backer.page.getByRole("button", { name: "Post update", exact: true })).toBeDisabled();
    expect(await db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(0);
    await shot(backer.page, info, "uc32-waiting-for-photo.png");
    release();
    await expect(backer.page.getByRole("dialog").locator("img")).toHaveCount(1);
    await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
    await expect(backer.page.getByRole("dialog")).toHaveCount(0);
    const saved = await db.careUpdate.findFirstOrThrow({ where: { booking_id: bookingId, body } });
    expect(saved.media_ref).not.toBeNull();
  } finally { release(); }
});

test("UC-32: failed update keeps the dialog and draft without a success toast or saved record", async ({ n1 }, info) => {
  const { backer, bookingId } = n1;
  await backer.page.goto(`/bookings/${bookingId}`);
  await backer.page.getByRole("button", { name: "Post job update", exact: true }).click();
  const body = marker("failed care update");
  await backer.page.getByLabel("How is the pet doing?").fill(body);
  const routeUrl = `**/api${updatesPath(bookingId)}`;
  await backer.page.route(routeUrl, (route) => route.fulfill({ status: 503, json: { error: { message: "N1 simulated update failure" } } }));
  await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
  await expect(backer.page.getByRole("dialog").getByRole("alert")).toContainText("N1 simulated update failure");
  await expect(backer.page.getByLabel("How is the pet doing?")).toHaveValue(body);
  await expect(backer.page.getByText(/Update posted for/)).toHaveCount(0);
  expect(await db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(0);
  await shot(backer.page, info, "uc32-update-failure.png");
});

test("UC-32: status, time and media ownership are enforced by the backend", async ({ n1 }) => {
  const { owner, backer, bookingId, conversationId } = n1;
  const original = await db.booking.findUniqueOrThrow({ where: { booking_id: bookingId } });
  const now = Date.now();
  const body = marker("policy");
  const states = ["PendingPayment", "Completed", "Closed", "Cancelled"];
  try {
    for (const status of states) {
      await test.step(`${status} rejects an update`, async () => {
        await db.booking.update({ where: { booking_id: bookingId }, data: {
          status,
          confirmed_at: status === "PendingPayment" ? null : original.confirmed_at,
          completed_at: ["Completed", "Closed"].includes(status) ? new Date(now) : null,
          cancelled_at: status === "Cancelled" ? new Date(now) : null,
        } });
        expect((await backer.api("POST", updatesPath(bookingId), { body })).status).toBe(status === "PendingPayment" ? 404 : 409);
      });
    }
    await db.booking.update({ where: { booking_id: bookingId }, data: { status: "Confirmed", confirmed_at: original.confirmed_at, completed_at: null, cancelled_at: null, starts_at: new Date(now + 60000) } });
    expect((await backer.api("POST", updatesPath(bookingId), { body })).status).toBe(409);
    await db.booking.update({ where: { booking_id: bookingId }, data: { starts_at: new Date(now - 60000) } });
    expect((await backer.api("POST", updatesPath(bookingId), { body })).status).toBe(200);
    // Stage 3 N1/UC-32 requires updates during the booked service period (TO-BE P).
    await db.booking.update({ where: { booking_id: bookingId }, data: { ends_at: new Date(now - 1000) } });
    expect((await backer.api("POST", updatesPath(bookingId), { body: `${body} after booked end` })).status).toBe(409);
    expect((await ok(backer.api("GET", `/bookings/${bookingId}`))).can.postUpdate.allowed).toBe(false);
    expect((await ok(backer.api("GET", threadPath(conversationId)))).conversation.canPostUpdate).toBe(false);
  } finally {
    await db.booking.update({ where: { booking_id: bookingId }, data: { status: original.status, starts_at: original.starts_at, ends_at: original.ends_at, confirmed_at: original.confirmed_at, completed_at: original.completed_at, cancelled_at: original.cancelled_at } });
  }
  const foreignRef = await upload(owner);
  expect((await backer.api("POST", updatesPath(bookingId), { body, mediaRef: foreignRef })).status).toBe(403);
  for (const mediaRef of ["https://example.invalid/private.jpg", `/api/media/${crypto.randomUUID()}`]) {
    expect([400, 403]).toContain((await backer.api("POST", updatesPath(bookingId), { body, mediaRef })).status);
  }
  for (const text of [" ", "x".repeat(1001)]) expect((await backer.api("POST", updatesPath(bookingId), { body: text })).status).toBe(400);
  const video = await backer.api.request.post("/api/media", { multipart: { file: { name: "video.mp4", mimeType: "image/jpeg", buffer: Buffer.from("not an image: video bytes") } } });
  expect(video.status()).toBe(400);
});

test("UC-32: the service expires while an update dialog is open; backend rejects it and both entry points close", async ({ n1 }, info) => {
  const { backer, owner, bookingId, conversationId } = n1;
  const original = await db.booking.findUniqueOrThrow({ where: { booking_id: bookingId } });
  const body = marker("expired open dialog");
  try {
    await backer.page.goto(`/messages/${conversationId}`);
    await backer.page.getByRole("button", { name: "Job update", exact: true }).click();
    await backer.page.getByLabel("How is the pet doing?").fill(body);
    await db.booking.update({ where: { booking_id: bookingId }, data: { ends_at: new Date(Date.now() - 1) } });
    const response = backer.page.waitForResponse((res) => res.url().endsWith(`/api${updatesPath(bookingId)}`) && res.request().method() === "POST");
    await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
    expect((await response).status()).toBe(409);
    await expect(backer.page.getByRole("dialog").getByRole("alert")).toContainText("service period has ended");
    await expect(backer.page.getByLabel("How is the pet doing?")).toHaveValue(body);
    expect(await db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(0);
    await shot(backer.page, info, "uc32-expired-open-dialog.png");
    await backer.page.goto(`/messages/${conversationId}`);
    await expect(backer.page.getByRole("button", { name: "Job update", exact: true })).toHaveCount(0);
    await backer.page.goto(`/bookings/${bookingId}`);
    await expect(backer.page.getByRole("button", { name: "Post job update", exact: true })).toHaveCount(0);
    await owner.page.goto(`/bookings/${bookingId}`);
    await expect(owner.page.getByRole("heading", { name: "Job updates", exact: true })).toBeVisible();
  } finally {
    await db.booking.update({ where: { booking_id: bookingId }, data: { ends_at: original.ends_at } });
  }
});

test("UC-32: private image is not served from a previous participant's browser cache after logout", async ({ n1 }) => {
  const { backer, bookingId } = n1;
  const ref = await upload(backer);
  await ok(backer.api("POST", updatesPath(bookingId), { body: marker("private cache"), mediaRef: ref }));
  await backer.page.goto(`/bookings/${bookingId}`);
  expect(await backer.page.evaluate(async (url) => (await fetch(url)).status, ref)).toBe(200);
  await backer.page.context().clearCookies();
  // Normal browser fetch, cache enabled: authorization must be checked again after the session ends.
  expect(await backer.page.evaluate(async (url) => (await fetch(url)).status, ref)).toBe(404);
});

test("F01: two synchronous Care Update submits persist one request and record", async ({ n1 }, info) => {
  const { backer, bookingId } = n1;
  await backer.page.goto(`/bookings/${bookingId}`);
  await backer.page.getByRole("button", { name: "Post job update", exact: true }).click();
  const body = marker("F01 one interaction");
  await backer.page.getByLabel("How is the pet doing?").fill(body);
  let release!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  let posts = 0;
  await backer.page.route(`**/api${updatesPath(bookingId)}`, async (route) => { posts++; await gate; await route.continue(); });
  try {
    await backer.page.getByRole("dialog").locator("form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
    await expect(backer.page.getByRole("button", { name: "Post update", exact: true })).toBeDisabled();
    await backer.page.waitForTimeout(300);
    release();
    await expect(backer.page.getByRole("dialog")).toHaveCount(0);
    await expect.poll(() => db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(1);
    expect(posts).toBe(1);
    await shot(backer.page, info, "f01-single-care-update.png");
  } finally { release(); }
});

test("F01: Care Update failure releases the synchronous lock and a retry can save", async ({ n1 }) => {
  const { backer, bookingId } = n1;
  await backer.page.goto(`/bookings/${bookingId}`);
  await backer.page.getByRole("button", { name: "Post job update", exact: true }).click();
  const body = marker("F01 retry");
  await backer.page.getByLabel("How is the pet doing?").fill(body);
  const endpoint = `**/api${updatesPath(bookingId)}`;
  await backer.page.route(endpoint, (route) => route.fulfill({ status: 503, json: { error: { message: "F01 unavailable" } } }));
  await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
  await expect(backer.page.getByRole("dialog").getByRole("alert")).toContainText("F01 unavailable");
  await expect(backer.page.getByLabel("How is the pet doing?")).toHaveValue(body);
  expect(await db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(0);
  await backer.page.unroute(endpoint);
  await backer.page.getByRole("button", { name: "Post update", exact: true }).click();
  await expect(backer.page.getByRole("dialog")).toHaveCount(0);
  expect(await db.careUpdate.count({ where: { booking_id: bookingId, body } })).toBe(1);
});

for (const outcome of ["success", "failure"] as const) {
  test(`F02: A ${outcome} response preserves a newer draft B`, async ({ n1 }, info) => {
    const { owner, conversationId } = n1;
    await owner.page.goto(`/messages/${conversationId}`);
    const a = marker("F02 message A"), b = marker("F02 draft B");
    const input = owner.page.getByRole("textbox", { name: "Message", exact: true });
    let release!: () => void, captured!: () => void;
    const gate = new Promise<void>((done) => { release = done; });
    const ready = new Promise<void>((done) => { captured = done; });
    const endpoint = `**/api${threadPath(conversationId)}`;
    await owner.page.route(endpoint, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      const response = outcome === "success" ? await route.fetch() : null;
      captured(); await gate;
      if (response) await route.fulfill({ response });
      else await route.abort("failed");
    });
    try {
      await input.fill(a);
      await owner.page.getByRole("button", { name: "Send", exact: true }).click();
      await ready;
      await input.fill(b);
      release();
      await expect(owner.page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
      await expect(input).toHaveValue(b);
      expect(await db.message.count({ where: { conversation_id: conversationId, body: a } })).toBe(outcome === "success" ? 1 : 0);
      if (outcome === "success") await expect(log(owner.page).getByText(a, { exact: true })).toHaveCount(1);
      else await expect(owner.page.getByRole("region", { name: "Conversation with Linh Pham" }).getByRole("alert")).toContainText("could not reach the server");
      await shot(owner.page, info, `f02-${outcome}-preserves-draft.png`);
      await owner.page.unroute(endpoint);
      await owner.page.getByRole("button", { name: "Send", exact: true }).click();
      await expect(log(owner.page).getByText(b, { exact: true })).toHaveCount(1);
      expect(await db.message.count({ where: { conversation_id: conversationId, body: b } })).toBe(1);
    } finally { release(); }
  });
}

test("F02: editing back to the same text is still a new draft", async ({ n1 }) => {
  const { owner, conversationId } = n1;
  await owner.page.goto(`/messages/${conversationId}`);
  const input = owner.page.getByRole("textbox", { name: "Message", exact: true });
  const text = marker("F02 same text new edit");
  let release!: () => void, captured!: () => void;
  const gate = new Promise<void>((done) => { release = done; });
  const ready = new Promise<void>((done) => { captured = done; });
  const endpoint = `**/api${threadPath(conversationId)}`;
  await owner.page.route(endpoint, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch(); captured(); await gate; await route.fulfill({ response });
  });
  try {
    await input.fill(text);
    await owner.page.getByRole("button", { name: "Send", exact: true }).click();
    await ready;
    await input.fill("Another draft"); await input.fill(text);
    release();
    await expect(owner.page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
    await expect(input).toHaveValue(text);
    await owner.page.unroute(endpoint);
    await owner.page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(log(owner.page).getByText(text, { exact: true })).toHaveCount(2);
    expect(await db.message.count({ where: { conversation_id: conversationId, body: text } })).toBe(2);
  } finally { release(); }
});
