import "dotenv/config";
import { expect, type APIRequestContext, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { dayKey } from "../../src/shared/dates";
import { readFile } from "node:fs/promises";

export const PASSWORD = process.env.DEMO_PASSWORD!;
export const OWNER = "owner@petcare.test";
export const BACKER = "backer@petcare.test";
export const BOTH = "both@petcare.test";
const DAY = 86_400_000;
const sessionContexts = new Set<BrowserContext>();

/** Dispose manual sessions after each test, as the Owner fixture already does. */
export async function closeSessions(browser: Browser) {
  await Promise.all([...sessionContexts].filter((context) => context.browser() === browser).map((context) => context.close()));
}

/** Value for a datetime-local input, in Vietnam time. */
export const local = (offset: number, time = "09:00") => `${dayKey(new Date(Date.now() + offset * DAY))}T${time}`;
export const iso = (offset: number, time = "09:00") => new Date(`${local(offset, time)}:00+07:00`).toISOString();

let counter = 0;
export const uniqueEmail = (name: string) => `${name}.${Date.now()}.${counter++}@petcare.test`;

type Result = { status: number; data: any; error?: { code: string; message: string; fields?: Record<string, string> } };
export type Client = ((method: string, path: string, body?: unknown) => Promise<Result>) & { request: APIRequestContext };

export function client(request: APIRequestContext): Client {
  const call = async (method: string, path: string, body?: unknown): Promise<Result> => {
    const res = await request.fetch(`/api${path}`, { method, data: body, headers: { "content-type": "application/json" } });
    const json = await res.json();
    return { status: res.status(), data: json.data, error: json.error };
  };
  return Object.assign(call, { request });
}

export async function ok(result: Promise<Result>) {
  const r = await result;
  expect(r.status, JSON.stringify(r.error)).toBe(200);
  return r.data;
}

/** Use real owner-owned bytes, as required for newly created Pet profiles. */
export async function uploadPetPhoto(api: Client, file = "public/demo/cat-silver.jpg") {
  const response = await api.request.post("/api/media", { multipart: { file: { name: "pet.jpg", mimeType: "image/jpeg", buffer: await readFile(file) } } });
  if (!response.ok()) throw new Error(`Fixture upload failed: ${response.status()}`);
  return (await response.json()).data.ref as string;
}

/** A separate browser session, logged in with a seeded or a new account. */
export async function session(browser: Browser, who: { email: string } | { register: string }): Promise<{ page: Page; api: Client; email: string }> {
  const context = await browser.newContext();
  sessionContexts.add(context);
  context.on("close", () => sessionContexts.delete(context));
  const api = client(context.request);
  const email = "email" in who ? who.email : uniqueEmail(who.register.toLowerCase().replace(/\W/g, ""));
  if ("email" in who) await ok(api("POST", "/auth/login", { email, password: PASSWORD }));
  else await ok(api("POST", "/auth/register", { email, displayName: who.register, password: PASSWORD, confirmPassword: PASSWORD }));
  return { page: await context.newPage(), api, email };
}

/** Creates and submits a request through the API. Starts today at midnight by default, so a paid booking is in service at once. */
export async function submittedRequest(owner: Client, o: { start?: string; end?: string; category?: string; listingId?: string; pets?: number } = {}) {
  const petIds: string[] = [];
  for (let n = 0; n < (o.pets ?? 1); n++) {
    petIds.push((await ok(owner("POST", "/pets", { name: `Testcat ${n + 1}`, species: "Cat", breed: "", weightBand: "1-5kg", photos: [await uploadPetPhoto(owner)] }))).id);
  }
  const { id } = await ok(
    owner("POST", "/requests", {
      category: o.category ?? "Pet Boarding", targetListingId: o.listingId, location: "District 1, Ho Chi Minh City",
      startsAt: o.start ?? iso(0, "00:00"), endsAt: o.end ?? iso(2), petIds, pickupRequired: false, notes: "",
    }),
  );
  await ok(owner("POST", `/requests/${id}/submit`));
  return id as string;
}

export async function quoteFor(backer: Client, requestId: string, unitAmount = "150000") {
  await ok(backer("POST", `/jobs/${requestId}/interest`));
  const job = await ok(backer("GET", `/jobs/${requestId}`));
  await ok(backer("POST", `/jobs/${requestId}/quotation`, { listingId: job.listings[0].id, items: [{ itemType: "Pet Boarding", unit: "night", quantity: "2", unitAmount }] }));
  return (await ok(backer("GET", `/jobs/${requestId}`))).quotation as { id: string; total: string; version: number };
}

export const payment = (q: { total: string; version: number }, outcome = "success", attemptKey: string = crypto.randomUUID()) => ({ attemptKey, method: "Demo card", outcome, expectedAmount: q.total, expectedVersion: q.version, agreeTerms: true });

export async function paidBooking(owner: Client, backer: Client, o: Parameters<typeof submittedRequest>[1] = {}) {
  const requestId = await submittedRequest(owner, o);
  const quotation = await quoteFor(backer, requestId);
  const paid = await ok(owner("POST", `/quotations/${quotation.id}/pay`, payment(quotation)));
  return { requestId, quotation, bookingId: paid.bookingId as string };
}
