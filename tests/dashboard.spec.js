import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const endpoint = "**/api/dashboard/admissions";
const sampleAdmissions = {
  totalAdmissions: 9,
  byCourse: [
    { name: "MEAN Stack", count: 4 },
    { name: "MERN Stack", count: 4 },
    { name: "Full Stack", count: 1 },
  ],
  byLocation: [
    { name: "Mumbai", count: 4 },
    { name: "Pune", count: 4 },
    { name: "Delhi", count: 1 },
  ],
};

async function expectChart(page, title, axisLabel, entries) {
  const chart = page.getByRole("region", { name: title });
  await expect(chart.getByRole("heading", { name: title })).toBeVisible();
  await expect(chart.getByText(axisLabel, { exact: true })).toBeVisible();
  await expect(
    chart.getByText("Admissions", { exact: true }).first(),
  ).toBeVisible();
  const rows = chart.getByRole("listitem");
  await expect(rows).toHaveCount(entries.length);
  for (const [index, { name, count }] of entries.entries()) {
    await expect(rows.nth(index)).toContainText(name);
    await expect(
      rows.nth(index).getByText(String(count), { exact: true }),
    ).toBeVisible();
  }
}

test("footer opens the latest admissions dashboard with sorted bars and all tied leaders", async ({
  page,
}) => {
  let releaseResponse;
  const responseReady = new Promise((resolve) => {
    releaseResponse = resolve;
  });
  let requests = 0;
  await page.route(endpoint, async (route) => {
    requests += 1;
    await responseReady;
    await route.fulfill({ json: sampleAdmissions });
  });

  await page.goto("/#/home");
  expect(requests).toBe(0);
  const footerLink = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Dashboard", exact: true });
  await footerLink.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Admissions dashboard" }),
  ).toBeVisible();
  await expect(
    page.getByText("Loading admissions…", { exact: true }),
  ).toBeVisible();
  expect(requests).toBe(1);
  releaseResponse();

  const main = page.getByRole("main");
  await expect(
    main.getByText("Total Admissions", { exact: true }).locator(".."),
  ).toContainText("9");
  const leadingCourses = main
    .getByText("Course with the Most Admissions", { exact: true })
    .locator("..");
  await expect(leadingCourses).toContainText("MEAN Stack");
  await expect(leadingCourses).toContainText("MERN Stack");
  const leadingLocations = main
    .getByText("Location with the Most Admissions", { exact: true })
    .locator("..");
  await expect(leadingLocations).toContainText("Mumbai");
  await expect(leadingLocations).toContainText("Pune");
  await expectChart(
    page,
    "Admissions by Course",
    "Course",
    sampleAdmissions.byCourse,
  );
  await expectChart(
    page,
    "Admissions by Location",
    "Location",
    sampleAdmissions.byLocation,
  );
});

test("dashboard explains when there are no registrations", async ({ page }) => {
  await page.route(endpoint, (route) =>
    route.fulfill({
      json: { totalAdmissions: 0, byCourse: [], byLocation: [] },
    }),
  );
  await page.goto("/#/dashboard");
  await expect(
    page.getByText("No admissions yet", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(0);
});

test("dashboard retries a failed load", async ({ page }) => {
  let shouldFail = true;
  let requests = 0;
  await page.route(endpoint, (route) => {
    requests += 1;
    return shouldFail
      ? route.fulfill({ status: 503, json: { message: "Unavailable" } })
      : route.fulfill({ json: sampleAdmissions });
  });
  await page.goto("/#/dashboard");
  await expect(
    page.getByText("Unable to load admissions", { exact: true }),
  ).toBeVisible();
  shouldFail = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(
    page
      .getByRole("region", { name: "Admissions by Course" })
      .getByRole("listitem"),
  ).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
  expect(requests).toBe(2);
});

test("opening the dashboard again fetches current registration counts", async ({
  page,
}) => {
  let requests = 0;
  await page.route(endpoint, (route) => {
    requests += 1;
    const totalAdmissions = requests === 1 ? 1 : 2;
    return route.fulfill({
      json: {
        totalAdmissions,
        byCourse: [{ name: "MEAN Stack", count: totalAdmissions }],
        byLocation: [{ name: "Pune", count: totalAdmissions }],
      },
    });
  });
  await page.goto("/#/dashboard");
  const total = page
    .getByText("Total Admissions", { exact: true })
    .locator("..");
  await expect(total).toContainText("1");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Home", exact: true })
    .click();
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Dashboard", exact: true })
    .click();
  await expect(total).toContainText("2");
  expect(requests).toBe(2);
});

for (const width of [360, 768, 1440]) {
  test(`dashboard charts fit and pass automated accessibility checks at ${width}px`, async ({
    page,
  }) => {
    await page.route(endpoint, (route) =>
      route.fulfill({ json: sampleAdmissions }),
    );
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#/dashboard");
    await expect(
      page
        .getByRole("region", { name: "Admissions by Location" })
        .getByRole("listitem"),
    ).toHaveCount(3);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  });
}
