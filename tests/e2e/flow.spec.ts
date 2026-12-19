// The complete journey through the user interface, run at desktop, tablet and mobile widths.
import { expect, test } from "@playwright/test";
import { BACKER, PASSWORD, client, local, ok, session, uniqueEmail, closeSessions } from "./helpers";

test.afterEach(async ({ browser }) => closeSessions(browser));

test("owner and Backer complete a booking from discovery to review", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const email = uniqueEmail("flow");
  const owner = client(page.context().request);

  // UC-02, UC-03: a Visitor searches and opens a listing.
  await page.goto("/");
  await page.getByLabel("Service", { exact: true }).selectOption("Pet Boarding");
  await page.getByLabel("Pet type").selectOption("Cat");
  await page.getByRole("button", { name: /search|find/i }).click();
  await expect(page).toHaveURL(/\/services\?/);
  await page.getByRole("link", { name: "Happy Paws Boarding" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Happy Paws Boarding" })).toBeVisible();

  // Contact Now needs an account. UC-05.
  await page.getByRole("link", { name: "Contact Now" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole("link", { name: "Create an account" }).click();
  // Both login and registration have an Email field. Wait for the new form first.
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByLabel("User name").fill("Flow Tester");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill("different-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("The passwords do not match.")).toBeVisible();
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();

  // UC-10: prepare the request. Steps validate before moving on.
  await expect(page.getByRole("heading", { name: "When and where do you need the service?" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Choose a start date.")).toBeVisible();
  await page.getByLabel("Start").fill(local(0, "00:00"));
  await page.getByLabel("End").fill(local(-1));
  await page.getByLabel("Where do you need the service?").fill("District 1, Ho Chi Minh City");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("The end must be after the start.")).toBeVisible();
  await page.getByLabel("End").fill(local(2));
  await page.getByRole("button", { name: "Next" }).click();

  // UC-08: add the first pet from inside the request.
  await expect(page.getByRole("heading", { name: "Select your pets" })).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Select at least one pet.")).toBeVisible();
  await page.getByRole("button", { name: "Add a pet" }).click();
  const petDialog = page.getByRole("dialog");
  await petDialog.locator('input[type="file"]').setInputFiles("public/demo/cat-silver.jpg");
  await expect(petDialog.locator("img")).toHaveCount(1);
  await petDialog.getByLabel("Pet name").fill("Miso");
  await petDialog.getByLabel("Pet type").selectOption("Cat");
  await petDialog.getByLabel("Pet size").selectOption("1-5kg");
  await petDialog.getByLabel("Pet gender").selectOption("Female");
  await petDialog.getByLabel("Pet date of birth").fill("2024-02-29");
  await petDialog.getByLabel("Clinic", { exact: false }).fill("FLOW_OWNER_PRIVATE_CLINIC");
  await petDialog.getByLabel("Health notes").fill("FLOW_OWNER_PRIVATE_HEALTH");
  await petDialog.getByLabel("Behavior notes").fill("FLOW_OWNER_PRIVATE_BEHAVIOR");
  await petDialog.getByRole("button", { name: /add|save/i }).last().click();
  await expect(page.getByRole("checkbox", { name: /Miso/ })).toBeChecked();
  expect((await ok(owner("GET", "/pets")))[0]).toMatchObject({ sex: "Female", birthdate: "2024-02-29", clinic: "FLOW_OWNER_PRIVATE_CLINIC", health: "FLOW_OWNER_PRIVATE_HEALTH", behavior: "FLOW_OWNER_PRIVATE_BEHAVIOR" });
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("Additional notes").fill("Miso eats at 7 in the morning.");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel("No, I will bring my pet").check();
  await page.getByRole("button", { name: "Next" }).click();

  // Request Summary, Edit, Submit. UC-11.
  await expect(page.getByRole("heading", { name: "Request Summary" })).toBeVisible();
  await page.getByRole("button", { name: /edit notes/i }).click();
  await page.getByLabel("Additional notes").fill("Miso eats at 7 in the morning and is shy.");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("is shy.")).toBeVisible();
  await page.getByRole("button", { name: /submit/i }).click();
  await expect(page.getByText(/Linh Pham can now review your request/)).toBeVisible();
  await page.getByRole("link", { name: "View request" }).click();
  await expect(page.getByRole("heading", { name: "Waiting for quotes" })).toBeVisible();
  const requestId = page.url().split("/").pop()!;

  // UC-29, UC-30: the Backer finds the job and quotes.
  const { page: sitter, api: backer } = await session(browser, { email: BACKER });
  await sitter.setViewportSize(page.viewportSize()!);
  await sitter.goto("/jobs");
  await sitter.getByRole("link", { name: "Flow Tester" }).first().click();
  await expect(sitter.getByRole("heading", { name: "Job Summary" })).toBeVisible();
  await expect(sitter.getByText("Miso eats at 7 in the morning and is shy.")).toBeVisible();
  await sitter.getByRole("button", { name: "I am interested" }).click();
  await expect(sitter.getByRole("heading", { name: "Your quote" })).toBeVisible();
  // BR: interest alone shows the owner nothing and hires nobody.
  expect((await ok(owner("GET", `/requests/${requestId}`))).request?.milestone ?? (await ok(owner("GET", `/requests/${requestId}`))).milestone).toBe("Open");

  await sitter.getByRole("textbox", { name: /Price/ }).first().fill("");
  await sitter.getByRole("button", { name: "Send quote" }).click();
  await expect(sitter.getByText("Enter an amount.")).toBeVisible();
  await sitter.getByRole("textbox", { name: /Price/ }).first().fill("140000");
  await sitter.getByRole("button", { name: "Send quote" }).click();
  await expect(sitter.getByRole("button", { name: "Edit quote" })).toBeVisible();
  await sitter.getByRole("button", { name: "Edit quote" }).click();
  await sitter.getByRole("textbox", { name: /Price/ }).first().fill("150000");
  await sitter.getByRole("button", { name: "Save quote" }).click();
  await expect(sitter.getByTestId("quotation-total")).toHaveText("300,000 VND");

  // UC-12: the owner sees the quote; the request is still not Hired.
  await page.reload();
  await expect(page.getByTestId("quote-card")).toHaveCount(1);
  await expect(page.getByTestId("quote-card")).toContainText("300,000 VND");
  await expect(page.getByText("Receiving quotes")).toBeVisible();

  // UC-13: chat in both directions.
  await page.getByRole("link", { name: "Message", exact: true }).click();
  await page.getByRole("textbox", { name: "Message" }).fill("Hello Linh, can Miso bring a blanket?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("log").getByText("Hello Linh, can Miso bring a blanket?")).toBeVisible();
  await sitter.reload();
  await sitter.getByRole("link", { name: "Message Flow Tester" }).click();
  await expect(sitter.getByRole("log").getByText("Hello Linh, can Miso bring a blanket?")).toBeVisible();
  await sitter.getByRole("textbox", { name: "Message" }).fill("Of course, bring anything that smells like home.");
  await sitter.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("log").getByText("Of course, bring anything that smells like home.")).toBeVisible({ timeout: 15_000 });

  // UC-14: terms, failed payment, unresolved payment, success.
  await page.getByRole("link", { name: "Book it" }).click();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await expect(page.getByText("Choose a payment method.")).toBeVisible();
  await expect(page.getByText("Agree to the terms before paying.")).toBeVisible();
  await page.getByLabel("Demo card").check();
  await page.getByLabel(/I have reviewed the charges/).check();
  await page.getByRole("radio", { name: "Payment fails" }).check();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await expect(page.getByText("You were not charged and the booking is not confirmed.", { exact: false })).toBeVisible();
  const jobs = () => ok(backer("GET", `/jobs/${requestId}`));
  expect((await jobs()).requestStatus).toBe("Submitted");

  await page.getByLabel("Result stays unresolved").check();
  await page.getByRole("button", { name: /^Try again/ }).click();
  await expect(page.getByText("Payment result not confirmed yet")).toBeVisible();
  await page.getByRole("button", { name: "Payment did not go through" }).click();
  await expect(page.getByRole("button", { name: /^Try again/ })).toBeVisible();
  expect((await jobs()).requestStatus).toBe("Submitted");

  await page.getByLabel("Demo card").check();
  await page.getByLabel(/I have reviewed the charges/).check();
  await page.getByRole("radio", { name: "Payment succeeds" }).check();
  await page.getByRole("button", { name: /^Try again/ }).click();
  await expect(page.getByText("Payment successful. Your booking is confirmed.")).toBeVisible();
  await expect(page.getByText("In service", { exact: true })).toBeVisible();
  expect((await jobs()).requestStatus).toBe("Hired");
  const bookingUrl = page.url().split("?")[0];

  // UC-32: a job update with a photo reaches the owner.
  await sitter.goto(bookingUrl);
  await sitter.getByRole("button", { name: "Post job update" }).click();
  await sitter.getByLabel("How is the pet doing?").fill("Miso found the sunny window.");
  await sitter.getByRole("dialog").locator('input[type="file"]').setInputFiles("public/demo/cat-nap.jpg");
  await expect(sitter.getByRole("dialog").locator("img")).toHaveCount(1);
  await sitter.getByRole("button", { name: "Post update" }).click();
  await expect(sitter.getByRole("listitem").getByText("Miso found the sunny window.")).toBeVisible();
  await page.goto(bookingUrl);
  await expect(page.getByText("Miso found the sunny window.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Review sitter and close booking" })).toHaveCount(0);

  // UC-33: the Backer completes the job.
  await sitter.getByRole("button", { name: "Complete job" }).click();
  await sitter.getByRole("button", { name: "The service is finished" }).click();
  await expect(sitter.getByText("Completed", { exact: true })).toBeVisible();

  // UC-15: the owner closes the booking and reviews.
  await page.reload();
  await page.getByRole("button", { name: "Review sitter and close booking" }).click();
  await page.getByRole("button", { name: "Confirm closure" }).click();
  await page.getByRole("button", { name: "Submit review and close booking" }).click();
  await expect(page.getByText("Choose a rating.")).toBeVisible();
  await page.getByRole("radio", { name: "5 stars" }).check({ force: true });
  const review = `Miso came home happy. ${Date.now()}`;
  await page.getByLabel("Your review").fill(review);
  await page.getByRole("button", { name: "Submit review and close booking" }).click();
  await expect(page.getByText("Reviewed", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toHaveCount(0);

  // The review is public.
  await page.getByRole("link", { name: "Message Linh Pham" }).waitFor();
  await page.goto("/services?location=District+1%2C+Ho+Chi+Minh+City&category=Pet+Boarding");
  await page.getByRole("link", { name: "Happy Paws Boarding" }).click();
  await expect(page.getByRole("heading", { name: "Reviews", exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(review)).toBeVisible();
});
