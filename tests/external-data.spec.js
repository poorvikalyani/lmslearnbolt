import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const usersEndpoint = "https://jsonplaceholder.typicode.com/users";
const sampleUser = {
  id: 42,
  name: "Sample Learner",
  username: "samplelearner",
  email: "sample@example.com",
  address: { city: "Sample City" },
  company: { name: "Sample Company" },
};
const corsHeaders = { "access-control-allow-origin": "*" };

for (const width of [360, 768, 1440]) {
  test(`external data loads on navigation and its table fits at ${width} CSS pixels`, async ({
    page,
  }) => {
    const methods = [];
    let releaseResponse;
    const responseReady = new Promise((resolve) => {
      releaseResponse = resolve;
    });
    await page.route(usersEndpoint, async (route) => {
      methods.push(route.request().method());
      await responseReady;
      await route.fulfill({ headers: corsHeaders, json: [sampleUser] });
    });

    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(methods).toEqual([]);
    if (width <= 920)
      await page.getByRole("button", { name: "Open menu" }).click();

    const navigation = page.getByRole("navigation", { name: "Main" });
    const links = navigation.getByRole("link");
    await expect(links.nth(2)).toHaveText("Registration");
    await expect(links.nth(3)).toHaveText("External Data");
    await expect(links.nth(4)).toHaveText("Activity");
    await expect(links.nth(5)).toHaveText("Contact Us");
    await navigation.getByRole("link", { name: "External Data" }).click();
    await expect(
      page.getByRole("heading", { name: "External Data" }),
    ).toBeVisible();
    await expect(
      page.getByText("Loading users…", { exact: true }),
    ).toBeVisible();
    releaseResponse();

    const table = page.getByRole("table", { name: "External users" });
    await expect(table.getByRole("columnheader")).toHaveText([
      "Name",
      "Username",
      "Email",
      "City",
      "Company",
    ]);
    await expect(table.getByRole("rowheader")).toHaveText(sampleUser.name);
    await expect(table.getByRole("cell")).toHaveText([
      sampleUser.username,
      sampleUser.email,
      sampleUser.address.city,
      sampleUser.company.name,
    ]);
    expect(methods.length).toBeGreaterThan(0);
    expect(new Set(methods)).toEqual(new Set(["GET"]));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);

    const scrollRegion = page.getByRole("region", {
      name: "Scrollable user table",
    });
    const scrollable = await scrollRegion.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    );
    expect(scrollable).toBe(width < 800);
    if (width === 360) {
      await scrollRegion.focus();
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() => scrollRegion.evaluate((element) => element.scrollLeft))
        .toBeGreaterThan(0);
    }
  });
}

test("external data shows an empty state when the API returns no users", async ({
  page,
}) => {
  await page.route(usersEndpoint, (route) =>
    route.fulfill({ headers: corsHeaders, json: [] }),
  );
  await page.goto("/#/external-data");
  await expect(page.getByText("No users found", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("external data recovers when a retry succeeds after a failed request", async ({
  page,
}) => {
  let shouldFail = true;
  await page.route(usersEndpoint, (route) =>
    shouldFail
      ? route.fulfill({ headers: corsHeaders, status: 503 })
      : route.fulfill({ headers: corsHeaders, json: [sampleUser] }),
  );
  await page.goto("/#/external-data");
  await expect(
    page.getByText("Unable to load users", { exact: true }),
  ).toBeVisible();
  shouldFail = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByRole("rowheader", { name: sampleUser.name }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
});

test("external data table has no automated WCAG A or AA violations", async ({
  page,
}) => {
  await page.route(usersEndpoint, (route) =>
    route.fulfill({ headers: corsHeaders, json: [sampleUser] }),
  );
  await page.goto("/#/external-data");
  await expect(page.getByRole("table")).toBeVisible();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});
