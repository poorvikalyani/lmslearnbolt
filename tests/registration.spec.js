import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const endpoint = "**/api/registrations";
const sample = {
  fullName: "Sample Learner",
  email: "learner@example.com",
  course: "MEAN Stack",
  location: "Bengaluru",
};

async function fillRegistration(page, values = sample) {
  await page
    .getByRole("textbox", { name: "Full name", exact: true })
    .fill(values.fullName);
  await page
    .getByRole("textbox", { name: "Email address", exact: true })
    .fill(values.email);
  await page
    .getByRole("textbox", { name: "Course", exact: true })
    .fill(values.course);
  await page
    .getByRole("textbox", { name: "Location", exact: true })
    .fill(values.location);
}

test("Registration validates all fields before sending a request", async ({
  page,
}) => {
  let requests = 0;
  await page.route(endpoint, (route) => {
    requests += 1;
    return route.fulfill({ status: 201, json: { id: 1 } });
  });
  await page.goto("/#/registration");
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  for (const label of ["Full name", "Email address", "Course", "Location"]) {
    await expect(
      page.getByRole("textbox", { name: label, exact: true }),
    ).toHaveAttribute("aria-invalid", "true");
  }
  await expect(
    page.getByRole("textbox", { name: "Full name", exact: true }),
  ).toBeFocused();
  await fillRegistration(page, {
    ...sample,
    fullName: "  ",
    email: "invalid-email",
  });
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByText("Enter a valid email address.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Enter your full name.", { exact: true }),
  ).toBeVisible();
  expect(requests).toBe(0);
});

test("Registration submits trimmed user entries and a submission identifier", async ({
  page,
}) => {
  let received;
  await page.route(endpoint, (route) => {
    received = route.request().postDataJSON();
    return route.fulfill({ status: 201, json: { id: 1 } });
  });
  await page.goto("/#/registration");
  const padded = Object.fromEntries(
    Object.entries(sample).map(([key, value]) => [key, `  ${value}  `]),
  );
  await fillRegistration(page, padded);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.locator(".registration-form").getByRole("status"),
  ).toContainText("Registration submitted successfully.");
  expect(received).toMatchObject(sample);
  expect(received.submissionId).toMatch(/^[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("textbox", { name: "Full name", exact: true }),
  ).toHaveValue(sample.fullName);
  await expect(page).toHaveURL(/#\/registration$/);
});

test("Registration retains entered values after a failure and reuses its submission identifier on retry", async ({
  page,
}) => {
  const requests = [];
  await page.route(endpoint, (route) => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({
      status: requests.length === 1 ? 503 : 201,
      json: requests.length === 1 ? { message: "Unavailable" } : { id: 1 },
    });
  });
  await page.goto("/#/registration");
  await fillRegistration(page);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.locator(".registration-form").getByRole("status"),
  ).toContainText("Unable to submit registration.");
  for (const [label, name] of [
    ["Full name", "fullName"],
    ["Email address", "email"],
    ["Course", "course"],
    ["Location", "location"],
  ]) {
    await expect(
      page.getByRole("textbox", { name: label, exact: true }),
    ).toHaveValue(sample[name]);
  }
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.locator(".registration-form").getByRole("status"),
  ).toContainText("Registration submitted successfully.");
  expect(requests).toHaveLength(2);
  expect(requests[0]).toEqual(requests[1]);
});

test("Registration prevents duplicate submissions while a save is pending", async ({
  page,
}) => {
  let releaseResponse;
  let requests = 0;
  const responseReady = new Promise((resolve) => {
    releaseResponse = resolve;
  });
  await page.route(endpoint, async (route) => {
    requests += 1;
    await responseReady;
    await route.fulfill({ status: 201, json: { id: 1 } });
  });
  await page.goto("/#/registration");
  await fillRegistration(page);
  await page.locator(".registration-form").evaluate((form) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(
    page.getByRole("button", { name: "Submitting…" }),
  ).toBeDisabled();
  await expect.poll(() => requests).toBe(1);
  releaseResponse();
  await expect(
    page.locator(".registration-form").getByRole("status"),
  ).toContainText("Registration submitted successfully.");
  expect(requests).toBe(1);
});

test("Registration displays server validation and returns focus to the rejected field", async ({
  page,
}) => {
  await page.route(endpoint, (route) =>
    route.fulfill({
      status: 422,
      json: { fieldErrors: { location: "Enter a valid location." } },
    }),
  );
  await page.goto("/#/registration");
  await fillRegistration(page);
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(
    page.getByText("Enter a valid location.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Location", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("textbox", { name: "Course", exact: true }),
  ).toHaveValue(sample.course);
});

for (const width of [360, 768, 1440]) {
  test(`Registration fields fit and remain accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#/registration");
    for (const label of ["Full name", "Email address", "Course", "Location"]) {
      await expect(
        page.getByRole("textbox", { name: label, exact: true }),
      ).toBeVisible();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  });
}
