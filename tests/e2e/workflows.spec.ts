// Cancellations, support, listings and account, through the user interface.
import { expect, test } from "@playwright/test";
import { BACKER, OWNER, PASSWORD, iso, ok, paidBooking, quoteFor, session, submittedRequest, closeSessions } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

test("UC-16: an owner cancels a request and Backers are cut off", async ({ browser }) => {
  const { page, api: owner } = await session(browser, { register: "Cancel Request" });
  const { page: sitter, api: backer } = await session(browser, { email: BACKER });
  const id = await submittedRequest(owner, { start: iso(30), end: iso(32) });
  const quote = await quoteFor(backer, id);

  await page.goto(`/requests/${id}`);
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Keep request" }).click();
  await expect(page.getByText("Receiving quotes")).toBeVisible();
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel request" }).click();
  await expect(page.getByText("You cancelled this request.", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Book it" })).toHaveCount(0);

  await page.goto(`/quotations/${quote.id}/book`);
  await expect(page.getByText("its quotes can no longer be booked", { exact: false })).toBeVisible();
  expect((await backer("PUT", `/quotations/${quote.id}`, { items: [{ itemType: "Pet Boarding", unit: "night", quantity: "1", unitAmount: "1" }] })).status).toBe(409);
  await sitter.goto(`/jobs/${id}`);
  await sitter.getByRole("link", { name: "Message Cancel Request" }).click();
  await expect(sitter.getByText("so the conversation is closed.", { exact: false })).toBeVisible();
});

test("UC-31: a Backer declines a job", async ({ browser }) => {
  const { page, api: owner } = await session(browser, { register: "Declined Owner" });
  const { page: sitter, api: backer } = await session(browser, { email: BACKER });
  const listing = (await ok(backer("GET", "/listings?category=Pet+Boarding"))).items.find((l: { title: string }) => l.title === "Happy Paws Boarding");
  const id = await submittedRequest(owner, { start: iso(33), end: iso(34), listingId: listing.id });
  await sitter.goto(`/jobs/${id}`);
  await sitter.getByRole("button", { name: "Decline" }).click();
  await sitter.getByRole("button", { name: "Decline job" }).click();
  await expect(sitter).toHaveURL(/\/jobs$/);
  await expect(sitter.getByRole("link", { name: "Declined Owner" })).toHaveCount(0);
  await page.goto(`/requests/${id}`);
  await expect(page.getByText("Linh Pham cannot take this job")).toBeVisible();
});

test("UC-17: cancelling before the service and from the Backer side", async ({ browser }) => {
  const { page, api: owner } = await session(browser, { register: "Early Cancel" });
  const { page: sitter, api: backer } = await session(browser, { email: BACKER });
  const first = await paidBooking(owner, backer, { start: iso(35), end: iso(36) });
  await page.goto(`/bookings/${first.bookingId}`);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel(/problem or dispute/)).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cancel booking" }).click();
  await expect(dialog.getByText("Choose a reason.")).toBeVisible();
  await dialog.getByLabel("Personal reasons").check();
  await dialog.getByLabel("Details").fill("Our trip was called off.");
  await dialog.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Pet Owner, before service: Our trip was called off.")).toBeVisible();

  const second = await paidBooking(owner, backer, { start: iso(37), end: iso(38) });
  await sitter.goto(`/bookings/${second.bookingId}`);
  await sitter.getByRole("button", { name: "Cancel booking" }).click();
  await sitter.getByLabel("I can no longer provide the service").check();
  await sitter.getByLabel("Details").fill("I am ill.");
  await sitter.getByRole("dialog").getByRole("button", { name: "Cancel booking" }).click();
  await expect(sitter.getByText("Backer, before service: I am ill.")).toBeVisible();
});

test("UC-17, UC-18, UC-19: dispute first, then cancel, then request a refund", async ({ browser }) => {
  const { page, api: owner } = await session(browser, { register: "Dispute Owner" });
  const { api: backer } = await session(browser, { email: BACKER });
  const { bookingId } = await paidBooking(owner, backer);

  await page.goto(`/bookings/${bookingId}`);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByLabel("A problem or dispute with the service").check();
  await expect(page.getByText("Report the dispute first")).toBeVisible();
  expect((await owner("POST", `/bookings/${bookingId}/cancel`, { reason: "dispute", details: "x" })).status).toBe(422);
  await page.getByRole("dialog").getByRole("link", { name: "Report a dispute" }).click();
  await expect(page.getByRole("combobox", { name: "Booking" })).toHaveValue(bookingId);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Title is required.")).toBeVisible();
  await page.getByLabel("Title").fill("No updates for a day");
  await page.getByLabel("Reason and description").fill("I have not heard from the Backer since yesterday.");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("heading", { name: "No updates for a day" })).toBeVisible();

  // Reporting does not cancel the booking.
  expect((await ok(owner("GET", `/bookings/${bookingId}`))).status).toBe("Confirmed");
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByText("You reported a dispute")).toBeVisible();
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByLabel("A problem or dispute with the service").check();
  await page.getByLabel("Details").fill("Still no answer.");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Pet Owner, after check-in, service dispute: Still no answer.")).toBeVisible();

  await page.getByRole("link", { name: "Request a refund" }).click();
  await page.getByLabel("Title").fill("Refund for the remaining days");
  await page.getByLabel("Reason and description").fill("The service stopped early.");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("heading", { name: "Refund for the remaining days" })).toBeVisible();
});

test("UC-22 to UC-27: a new Backer creates, edits, pauses and closes a listing", async ({ browser }) => {
  const { page } = await session(browser, { register: "New Backer" });
  const title = `Sunny Flat ${Date.now()}`;
  await page.goto("/listings");
  await page.getByRole("link", { name: "Create a listing" }).first().click();
  const next = page.getByRole("button", { name: "Next" });
  await next.click();
  await expect(page.getByText("Choose a service type.")).toBeVisible();
  await page.getByLabel("Service type").selectOption("Pet Boarding");
  await page.getByLabel("Listing title").fill(title);
  await page.getByRole("checkbox", { name: "Cat" }).check();
  await page.getByLabel("Capacity").fill("2");
  await next.click();
  await page.getByLabel("Introduction and service description").fill("A quiet flat with big windows.");
  await next.click();
  await next.click();
  await expect(page.getByText("Enter an amount.")).toBeVisible();
  await page.getByLabel("Price").fill("120000");
  await next.click();
  await page.locator("#petPhotos").setInputFiles(["public/demo/kitten.jpg", "public/demo/cat-white.jpg"], { timeout: 30_000 });
  await expect(page.getByText("You have 2.")).toBeVisible();
  await next.click();
  await expect(page.getByText("Add at least 3 photos of yourself or pets.")).toBeVisible();
  await page.locator("#petPhotos").setInputFiles("public/demo/cat-orange.jpg", { timeout: 30_000 });
  await expect(page.getByText("You have 3.")).toBeVisible();
  await page.locator("#placePhotos").setInputFiles("public/demo/room-chair.jpg", { timeout: 30_000 });
  await expect(page.getByText("You have 1.")).toBeVisible();
  await next.click();
  await page.getByLabel("Public location").fill("District 7, Ho Chi Minh City");
  await page.getByRole("button", { name: "Create listing" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Listed", { exact: true })).toBeVisible();

  const inSearch = async (count: number) => {
    await page.goto("/services?location=District+7%2C+Ho+Chi+Minh+City");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: title })).toHaveCount(count);
    await page.goto("/listings");
  };
  await inSearch(1);

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByRole("switch").check();
  await page.getByLabel("Minimum notice (hours)").fill("24");
  await page.getByRole("button", { name: "Save Instant Booking" }).click();
  await expect(page.getByText("Instant Booking settings saved")).toBeVisible();
  await page.getByRole("button", { name: /^Rates & availability/ }).click();
  await page.getByLabel("Price").fill("130000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("130,000 VND")).toBeVisible();

  const change = async (action: string) => {
    await page.getByRole("button", { name: /^More options/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: action }).click();
    await page.getByRole("dialog").getByRole("button", { name: action }).click();
  };
  await change("Pause listing");
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
  await inSearch(0);
  await change("List again");
  await expect(page.getByText("Listed", { exact: true })).toBeVisible();
  await change("Close listing");
  await expect(page.getByText("Closed", { exact: true })).toBeVisible();
  await inSearch(0);
});

test("UC-06, UC-07, UC-20: login, password change and log out", async ({ browser, page }) => {
  const { page: first, email } = await session(browser, { register: "Account Person" });
  await page.goto("/login?next=https://evil.example");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/profile/settings");
  await page.getByLabel("Name", { exact: true }).fill("Renamed Person");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your profile was saved")).toBeVisible();
  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByLabel("New password", { exact: true }).fill("a-new-password");
  await page.getByLabel("Confirm new password").fill("a-new-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText(/Password changed/)).toBeVisible();

  // The other session ended; this one continues.
  await first.goto("/profile");
  await expect(first).toHaveURL(/\/login/);
  await page.goto("/profile");
  await expect(page.getByText("Renamed Person")).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);
});

test("UC-08, UC-09: pets and favorites", async ({ browser }) => {
  const { page } = await session(browser, { register: "Pet Person" });
  await page.goto("/pets");
  await page.getByRole("link", { name: "Add a pet" }).first().click();
  await page.getByRole("button", { name: "Save pet info" }).click();
  await expect(page.getByText("Pet name is required.")).toBeVisible();
  await page.getByLabel("Pet name").fill("Tofu");
  await page.getByLabel("Pet type").selectOption("Rabbit");
  await page.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
  await expect(page.getByRole("button", { name: "Save pet info" })).toBeEnabled();
  await page.getByRole("button", { name: "Save pet info" }).click();
  await page.getByRole("link", { name: /Tofu/ }).click();
  await page.getByRole("button", { name: "Delete pet" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete pet" }).click();
  await expect(page.getByRole("heading", { name: "Add your first pet" })).toBeVisible();

  await page.goto("/services?category=Dog+Walking");
  await page.getByRole("link", { name: "Morning Walks in Thu Duc" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.goto("/favorites");
  await expect(page.getByRole("link", { name: "Morning Walks in Thu Duc" })).toBeVisible();
});

test("a draft can be resumed and discarded", async ({ browser }) => {
  const { page, api } = await session(browser, { register: "Draft Person" });
  const { id } = await ok(api("POST", "/requests", { category: "Pet Grooming", location: "District 3, Ho Chi Minh City", startsAt: iso(5), endsAt: iso(5, "11:00") }));
  await page.goto("/requests");
  await page.getByRole("link", { name: "Pet Grooming" }).click();
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  await ok(api("DELETE", `/requests/${id}`));
  await page.goto("/requests");
  await expect(page.getByRole("heading", { name: "You have no requests yet" })).toBeVisible();
});

test("search shows an empty state and the seeded owner sees every stage", async ({ browser }) => {
  const { page } = await session(browser, { email: OWNER });
  await page.goto("/services?location=Hue");
  await expect(page.getByRole("heading", { name: "No services match these filters" })).toBeVisible();
  await page.goto("/requests");
  for (const label of ["Preparing", "Open", "Receiving quotes", "Scheduled", "In service", "Completed", "Reviewed", "Cancelled"]) {
    await expect(page.getByText(label, { exact: true }).first(), label).toBeVisible();
  }
});
