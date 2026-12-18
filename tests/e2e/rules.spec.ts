// Server-side rules, called directly so the user interface cannot hide a missing check.
import { expect, test } from "@playwright/test";
import { BACKER, BOTH, OWNER, client, iso, ok, paidBooking, payment, quoteFor, session, submittedRequest, closeSessions } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

test("visitors can browse but every private endpoint asks for a login", async ({ page, request }) => {
  const visitor = client(request);
  expect((await visitor("GET", "/listings")).status).toBe(200);
  // The headline price is the main rate, not a cheaper add-on.
  const boarding = (await visitor("GET", "/listings?category=Pet+Boarding&sort=price-asc")).data.items;
  expect(boarding.every((l: any) => l.rates[0].unit === "night")).toBe(true);
  expect(boarding.find((l: any) => l.title === "Happy Paws Boarding").rates[0].amount).toBe("150000.00");
  const id = crypto.randomUUID();
  const calls: [string, string][] = [
    ["GET", "/pets"], ["POST", "/pets"], ["GET", "/requests"], ["POST", "/requests"], ["GET", `/requests/${id}`], ["POST", `/requests/${id}/submit`],
    ["POST", `/requests/${id}/cancel`], ["GET", "/jobs"], ["POST", `/jobs/${id}/interest`], ["POST", `/jobs/${id}/quotation`], ["POST", `/quotations/${id}/pay`],
    ["GET", `/bookings/${id}`], ["POST", `/bookings/${id}/complete`], ["POST", `/bookings/${id}/close`], ["POST", `/bookings/${id}/cancel`], ["POST", `/bookings/${id}/updates`],
    ["GET", "/conversations"], ["POST", "/listings"], ["POST", "/enquiries"], ["PATCH", "/account"],
  ];
  for (const [method, path] of calls) expect((await visitor(method, path, method === "GET" ? undefined : {})).status, `${method} ${path}`).toBe(401);
  for (const path of ["/requests", "/jobs", "/profile", "/messages", "/pets", "/listings", "/support"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}$`));
  }
});

test("people cannot read or change each other's records", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Private Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const { api: stranger, page } = await session(browser, { register: "Stranger" });
  const { requestId, quotation, bookingId } = await paidBooking(owner, backer, { start: iso(40), end: iso(42) });
  const pet = (await ok(owner("GET", "/pets")))[0];
  const conversation = (await ok(owner("GET", "/conversations")))[0];
  const listing = (await ok(backer("GET", "/listings"))).items[0];

  const denied: [string, string, unknown?][] = [
    ["GET", `/requests/${requestId}`], ["GET", `/bookings/${bookingId}`], ["GET", `/jobs/${requestId}`], ["GET", `/conversations/${conversation.id}/messages`],
    ["POST", `/conversations/${conversation.id}/messages`, { body: "hi" }], ["POST", `/requests/${requestId}/cancel`], ["POST", `/quotations/${quotation.id}/pay`, payment(quotation)],
    ["POST", `/bookings/${bookingId}/cancel`, { reason: "personal", details: "x" }], ["POST", `/bookings/${bookingId}/complete`], ["POST", `/bookings/${bookingId}/close`, { rating: 5 }],
    ["DELETE", `/pets/${pet.id}`], ["PUT", `/pets/${pet.id}`, { name: "Stolen", species: "Cat", photos: [] }], ["POST", `/listings/${listing.id}/status`, { action: "close" }],
    ["POST", "/enquiries", { kind: "refund", bookingId, title: "t", message: "m" }],
  ];
  for (const [method, path, body] of denied) expect([403, 404], `${method} ${path}`).toContain((await stranger(method, path, body)).status);
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();

  // Using someone else's pet in a request is refused too.
  expect((await stranger("POST", "/requests", { category: "Pet Boarding", petIds: [pet.id] })).status).toBe(403);
  // Each booking action belongs to one role.
  expect((await owner("POST", `/bookings/${bookingId}/complete`)).status).toBe(403);
  expect((await backer("POST", `/bookings/${bookingId}/close`, { rating: 5 })).status).toBe(403);
  expect((await ok(owner("GET", `/bookings/${bookingId}`))).status).toBe("Confirmed");
});

test("choosing a Backer: several quotes, pending booking, one Hired result", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Chooser" });
  const { api: linh } = await session(browser, { email: BACKER });
  const { api: bao } = await session(browser, { email: "bao@petcare.test" });
  const id = await submittedRequest(owner, { start: iso(50), end: iso(52) });
  const a = await quoteFor(linh, id, "150000");
  const b = await quoteFor(bao, id, "170000");
  const status = async () => (await ok(linh("GET", `/jobs/${id}`))).requestStatus;
  expect(await status()).toBe("Submitted");

  expect((await ok(owner("POST", `/quotations/${a.id}/pay`, payment(a, "failure")))).requestStatus).toBe("Submitted");
  // BR-05 handoff: a failed attempt permits revisions; stale version/amount still cannot pay.
  expect((await linh("PUT", `/quotations/${a.id}`, { items: [{ itemType: "Pet Boarding", unit: "night", quantity: "1", unitAmount: "1" }] })).status).toBe(200);
  expect((await owner("POST", `/quotations/${a.id}/pay`, payment(a))).status).toBe(409);
  expect((await owner("POST", `/quotations/${b.id}/pay`, { ...payment(b), expectedAmount: "1.00" })).status).toBe(409);

  // Switching to the other Backer keeps a single booking. A double click pays once.
  const body = payment(b);
  const both = await Promise.all([owner("POST", `/quotations/${b.id}/pay`, body), owner("POST", `/quotations/${b.id}/pay`, body), owner("POST", `/quotations/${a.id}/pay`, payment(a))]);
  expect(both.every((r) => r.status < 500)).toBe(true);
  const { id: bookingId } = { id: both.find((r) => r.status === 200)!.data.bookingId };
  const booking = await ok(owner("GET", `/bookings/${bookingId}`));
  expect(booking.status).toBe("Confirmed");
  expect(booking.payments.filter((p: { status: string }) => p.status === "Succeeded")).toHaveLength(1);
  expect(await status()).toBe("Hired");
  expect((await owner("POST", `/quotations/${a.id}/pay`, payment(a))).status).toBe(409);
});

test("invalid transitions are rejected", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Transitions" });
  const { api: backer } = await session(browser, { email: BACKER });

  const future = await paidBooking(owner, backer, { start: iso(60), end: iso(61) });
  expect((await owner("POST", `/requests/${future.requestId}/cancel`)).status).toBe(409);
  expect((await owner("POST", `/requests/${future.requestId}/submit`)).status).toBe(409);
  expect((await owner("PATCH", `/requests/${future.requestId}`, { notes: "late edit" })).status).toBe(409);
  expect((await backer("POST", `/bookings/${future.bookingId}/complete`)).status).toBe(409);
  expect((await backer("POST", `/bookings/${future.bookingId}/updates`, { body: "early" })).status).toBe(409);
  expect((await owner("POST", `/bookings/${future.bookingId}/close`, { rating: 5 })).status).toBe(409);
  expect((await owner("POST", "/enquiries", { kind: "dispute", bookingId: future.bookingId, title: "t", message: "m" })).status).toBe(422);

  await ok(owner("POST", `/bookings/${future.bookingId}/cancel`, { reason: "personal", details: "Plans changed" }));
  expect((await owner("POST", `/bookings/${future.bookingId}/cancel`, { reason: "personal", details: "Again" })).status).toBe(409);
  expect((await owner("POST", `/bookings/${future.bookingId}/close`, { rating: 5 })).status).toBe(409);

  const running = await paidBooking(owner, backer);
  await ok(backer("POST", `/bookings/${running.bookingId}/complete`));
  expect((await backer("POST", `/bookings/${running.bookingId}/complete`)).status).toBe(409);
  expect((await owner("POST", `/bookings/${running.bookingId}/cancel`, { reason: "other", details: "Too late" })).status).toBe(409);
  await ok(owner("POST", `/bookings/${running.bookingId}/close`, { rating: 4, comment: "" }));
  expect((await owner("POST", `/bookings/${running.bookingId}/close`, { rating: 4 })).status).toBe(409);
});

test("a listing cannot be booked above its capacity", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Capacity" });
  const { api: backer } = await session(browser, { email: "gia@petcare.test" });
  // Gentle Care for Senior Pets takes two pets at a time.
  const period = { start: iso(70), end: iso(72), pets: 2 };
  const ids = [await submittedRequest(owner, period), await submittedRequest(owner, period)];
  const quotes = [await quoteFor(backer, ids[0]), await quoteFor(backer, ids[1])];
  const results = await Promise.all(quotes.map((q) => owner("POST", `/quotations/${q.id}/pay`, payment(q))));
  expect(results.map((r) => r.status).sort()).toEqual([200, 422]);
});

test("invalid input and cross-site writes are refused", async ({ browser }) => {
  const { api: owner } = await session(browser, { register: "Input" });
  expect((await owner("POST", "/pets", { name: "  ", species: "Dragon" })).error?.fields).toMatchObject({ name: "Pet name is required.", species: "Choose a pet type." });
  expect((await owner("POST", "/requests", { category: "Pet Boarding", startsAt: iso(-3), endsAt: iso(2), location: "Hanoi" })).error?.fields).toHaveProperty("startsAt");
  const { id } = await ok(owner("POST", "/requests", { category: "Pet Boarding" }));
  expect((await owner("POST", `/requests/${id}/submit`)).status).toBe(400);
  expect((await owner("GET", "/bookings/not-an-id")).status).toBe(404);
  expect((await owner("POST", "/pets", { name: "Ref", species: "Cat", photos: ["https://example.com/x.jpg"] })).status).toBeGreaterThanOrEqual(400);
  const foreign = await owner.request.post("/api/pets", { data: { name: "X", species: "Cat" }, headers: { origin: "https://evil.example" } });
  expect(foreign.status()).toBe(403);
  const fake = await owner.request.post("/api/media", { multipart: { file: { name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from("<script>alert(1)</script>") } } });
  expect(fake.status()).toBeGreaterThanOrEqual(400);
  expect(fake.status()).toBeLessThan(500);
});

test("one account can be both Pet Owner and Backer, but not for its own request", async ({ browser }) => {
  const { api: alex } = await session(browser, { email: BOTH });
  const id = await submittedRequest(alex, { start: iso(80), end: iso(81) });
  expect((await ok(alex("GET", "/jobs"))).some((j: { requestId: string }) => j.requestId === id)).toBe(false);
  expect((await alex("POST", `/jobs/${id}/interest`)).status).toBe(404);
  const own = (await ok(alex("GET", "/listings?category=Pet+Boarding&location=Thu+Duc"))).items.find((l: { title: string }) => l.title === "Thu Duc Garden Stay");
  expect((await alex("POST", "/requests", { category: "Pet Boarding", targetListingId: own.id })).status).toBe(422);
  expect((await ok(alex("GET", "/requests"))).length).toBeGreaterThan(0);
  const { api: mai } = await session(browser, { email: OWNER });
  expect((await ok(mai("GET", "/jobs"))).length).toBe(0);
});
