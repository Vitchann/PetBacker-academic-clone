// W4: simulated payment (UC-14, R-03/R-04) and account recovery (UC-07), called through the API.
import { expect, test } from "@playwright/test";
import { decodeJwt, SignJWT } from "jose";
import { iso, BACKER, OWNER, PASSWORD, client, ok, payment, quoteFor, session, submittedRequest } from "./helpers";

// Each test books its own days, so the shared listing never runs out of room between tests.
let day = 20;
const freeDays = () => ({ start: iso(day, "00:00"), end: iso((day += 5) - 3) });

const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET);

test("UC-14 R-04: a repeated attempt key is processed once, and cannot be reused for other charges", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Repeat Payer" });
  const { api: backer } = await session(browser, { email: BACKER });
  const q = await quoteFor(backer, await submittedRequest(owner, freeDays()));

  const key = crypto.randomUUID();
  const first = await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "success", key)));
  const again = await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "success", key)));
  expect(again.paymentId).toBe(first.paymentId);
  expect(again.bookingId).toBe(first.bookingId);

  const booking = await ok(owner("GET", `/bookings/${first.bookingId}`));
  expect(booking.payments).toHaveLength(1);
  expect(booking.payments[0].status).toBe("Succeeded");

  // A paid request is closed to new attempts, whatever the key.
  expect((await owner("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(409);
});

test("UC-14 R-04: a key already used for other charges is refused", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Key Reuser" });
  const { api: backer } = await session(browser, { email: BACKER });
  const q = await quoteFor(backer, await submittedRequest(owner, freeDays()));

  const key = crypto.randomUUID();
  await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "failure", key)));
  const reused = await owner("POST", `/quotations/${q.id}/pay`, { ...payment(q, "success", key), expectedAmount: "1.00" });
  expect(reused.status).toBe(409);
});

test("UC-14 R-04: failure keeps its own record, a retry gets a new attempt, and success books exactly once", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Retry Payer" });
  const { api: backer } = await session(browser, { email: BACKER });
  const requestId = await submittedRequest(owner, freeDays());
  const q = await quoteFor(backer, requestId);

  const failed = await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "failure")));
  expect(failed).toMatchObject({ paymentStatus: "Failed", bookingStatus: "PendingPayment", requestStatus: "Submitted" });

  const paid = await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "success")));
  expect(paid).toMatchObject({ paymentStatus: "Succeeded", bookingStatus: "Confirmed", requestStatus: "Hired" });
  expect(paid.paymentId).not.toBe(failed.paymentId);
  expect(paid.bookingId).toBe(failed.bookingId);

  const booking = await ok(owner("GET", `/bookings/${paid.bookingId}`));
  expect(booking.payments.map((p: { status: string }) => p.status).sort()).toEqual(["Failed", "Succeeded"]);
});

test("UC-14 R-04: an unresolved attempt blocks a new charge until it is reconciled", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Pending Payer" });
  const { api: stranger } = await session(browser, { register: "Other Person" });
  const { api: backer } = await session(browser, { email: BACKER });
  const q = await quoteFor(backer, await submittedRequest(owner, freeDays()));

  const pending = await ok(owner("POST", `/quotations/${q.id}/pay`, payment(q, "unresolved")));
  expect(pending).toMatchObject({ paymentStatus: "Pending", bookingStatus: "PendingPayment", requestStatus: "Submitted" });
  expect((await owner("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(422);
  // The request cannot be cancelled while the payment is unresolved.
  expect((await owner("POST", `/requests/${pending.requestId ?? (await ok(owner("GET", `/quotations/${q.id}`))).requestId}/cancel`)).status).toBe(422);

  // Only the owner of the booking can settle it.
  expect((await stranger("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" })).status).toBe(404);
  expect((await backer("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" })).status).toBe(404);

  const settled = await ok(owner("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "success" }));
  expect(settled).toMatchObject({ paymentStatus: "Succeeded", bookingStatus: "Confirmed", requestStatus: "Hired" });

  // Reconciling again, even with the opposite result, changes nothing.
  const twice = await ok(owner("POST", `/payments/${pending.paymentId}/reconcile`, { outcome: "failure" }));
  expect(twice).toMatchObject({ paymentStatus: "Succeeded", bookingStatus: "Confirmed", requestStatus: "Hired" });
  const booking = await ok(owner("GET", `/bookings/${settled.bookingId}`));
  expect(booking.payments).toHaveLength(1);
});

test("UC-14: nobody can pay for a request that is not theirs, or without agreeing to the terms", async ({ browser }) => {
  const { api: owner } = await session(browser, { email: OWNER });
  const { api: other } = await session(browser, { register: "Not The Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const q = await quoteFor(backer, await submittedRequest(owner, freeDays()));

  expect((await other("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(404);
  expect((await backer("POST", `/quotations/${q.id}/pay`, payment(q))).status).toBe(404);
  expect((await owner("POST", `/quotations/${q.id}/pay`, { ...payment(q), agreeTerms: false })).status).toBe(400);
  expect((await owner("POST", `/quotations/${q.id}/pay`, { ...payment(q), method: "Visa 4242" })).status).toBe(400);
  expect((await owner("GET", `/quotations/${q.id}`)).data.bookingId).toBeNull();
});

test("UC-07: a reset link works once, and the old password and old sessions stop working", async ({ browser }) => {
  const { page, api, email } = await session(browser, { register: "Forgetful Person" });
  const stranger = client((await browser.newContext()).request);

  // The answer is the same for a known and an unknown email.
  const known = await stranger("POST", "/auth/reset-request", { email });
  const unknown = await stranger("POST", "/auth/reset-request", { email: "nobody.at.all@petcare.test" });
  expect(known.status).toBe(200);
  expect(unknown).toMatchObject({ status: 200, data: known.data });

  // The server only logs the link, so the test signs one the same way, from the session claims.
  const cookie = (await page.context().cookies()).find((c) => c.name === "pc_session")!;
  const claim = decodeJwt(cookie.value);
  const link = (expires: string, audience = "reset") =>
    new SignJWT({ v: claim.v }).setProtectedHeader({ alg: "HS256" }).setSubject(claim.sub!).setAudience(audience).setIssuedAt().setExpirationTime(expires).sign(secret());
  const body = (token: string, password = "brand-new-password") => ({ token, password, confirmPassword: password });

  expect((await stranger("POST", "/auth/reset", body("not-a-token"))).status).toBe(400);
  expect((await stranger("POST", "/auth/reset", body(await link("-1m")))).status).toBe(400);
  // A session cookie is not a reset link.
  expect((await stranger("POST", "/auth/reset", body(await link("30m", "session")))).status).toBe(400);
  expect((await stranger("POST", "/auth/reset", { ...body(await link("30m")), confirmPassword: "different" })).status).toBe(400);

  const token = await link("30m");
  await ok(stranger("POST", "/auth/reset", body(token)));
  expect((await stranger("POST", "/auth/reset", body(token, "another-password"))).status).toBe(400);

  const fresh = client((await browser.newContext()).request);
  const login = (password: string) => fresh("POST", "/auth/login", { email, password });
  expect((await login(PASSWORD)).status).toBe(400);
  expect((await login("brand-new-password")).status).toBe(200);
  expect((await api("GET", "/pets")).status).toBe(401);
});

test("UC-05, UC-06: registration refuses a duplicate email and a login does not reveal which part was wrong", async ({ browser }) => {
  const anon = client((await browser.newContext()).request);
  const dup = await anon("POST", "/auth/register", { email: OWNER, displayName: "Copycat", password: PASSWORD, confirmPassword: PASSWORD });
  expect(dup.status).toBe(409);

  const wrongPassword = await anon("POST", "/auth/login", { email: OWNER, password: "wrong-password" });
  const unknownEmail = await anon("POST", "/auth/login", { email: "nobody.here@petcare.test", password: "wrong-password" });
  expect(wrongPassword.status).toBe(400);
  expect(unknownEmail.status).toBe(400);
  expect(unknownEmail.error?.message).toBe(wrongPassword.error?.message);
});
