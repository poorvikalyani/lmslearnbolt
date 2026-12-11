import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function openSample(page) {
  await page.goto("/#/activity");
  await page.getByRole("button", { name: "Explore sample activity" }).click();
}

const sampleTab = (page, name) =>
  page.getByRole("tab", { name: new RegExp(`^${name}`) });

for (const width of [360, 768, 1024, 1440]) {
  test(`Activity navigation, signed-out state, and preview fit at ${width} CSS pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    if (width <= 1100)
      await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Activity", exact: true })
      .click();
    await expect(page).toHaveTitle("Activity | Learnbolt");
    await expect(page.locator("main")).toBeFocused();
    await expect(
      page.getByText("Activity is for signed-in learners.", { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(sampleTab(page, "To Do")).toHaveText("To Do0");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByRole("button", { name: "Explore sample activity" }).click();
    await expect(sampleTab(page, "To Do")).toBeFocused();
    await expect(sampleTab(page, "To Do")).toHaveText("To Do2");
    await expect(sampleTab(page, "Completed")).toHaveText("Completed1");
    await expect(sampleTab(page, "Wishlist")).toHaveText("Wishlist2");
    await expect(page.getByRole("article")).toHaveCount(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `tmp/activity-${width}.png`,
      fullPage: true,
    });
    await sampleTab(page, "Wishlist").click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await sampleTab(page, "Completed").click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}

test("Activity tabs support arrow keys, Home, End, and one keyboard tab stop", async ({
  page,
}) => {
  await openSample(page);
  await sampleTab(page, "To Do").focus();
  await page.keyboard.press("ArrowRight");
  await expect(sampleTab(page, "Completed")).toBeFocused();
  await expect(sampleTab(page, "Completed")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tabpanel")).toHaveAttribute(
    "aria-labelledby",
    "activity-tab-completed",
  );
  await page.keyboard.press("End");
  await expect(sampleTab(page, "Wishlist")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(sampleTab(page, "To Do")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(sampleTab(page, "Wishlist")).toBeFocused();
  await page.keyboard.press("Home");
  await expect(sampleTab(page, "To Do")).toBeFocused();
  await expect(page.getByRole("tablist").locator('[tabindex="0"]')).toHaveCount(
    1,
  );
});

test("Resume identifies the first incomplete lesson and completion moves a sample course once", async ({
  page,
}) => {
  await openSample(page);
  const react = page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: "React Fundamentals" }) });
  await react.getByRole("button", { name: "Resume" }).click();
  await expect(react.locator('[aria-current="step"]')).toContainText(
    "State and events",
  );
  await react.getByRole("button", { name: "Complete sample step" }).click();
  await expect(react.getByRole("progressbar")).toHaveAttribute("value", "2");
  await expect(react.locator('[aria-current="step"]')).toContainText(
    "Building an interactive page",
  );
  await react.getByRole("button", { name: "Complete sample step" }).click();
  await expect(react).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "moved to Completed" }),
  ).toBeFocused();
  await expect(sampleTab(page, "To Do")).toHaveText("To Do1");
  await sampleTab(page, "Completed").click();
  await expect(react).toHaveCount(1);
  await expect(sampleTab(page, "Completed")).toHaveText("Completed2");
  await expect(react.getByText(/^Completed /)).toBeVisible();
  await react.getByRole("button", { name: "Review", exact: true }).click();
  await expect(react.getByRole("listitem")).toHaveCount(3);
  await expect(
    react.getByRole("button", { name: "Complete sample step" }),
  ).toHaveCount(0);
});

test("sample wishlist free enrollment clears its entry and paid access opens support", async ({
  page,
}) => {
  await openSample(page);
  await sampleTab(page, "Wishlist").click();
  await page.getByRole("button", { name: "Try free enrollment" }).click();
  await expect(sampleTab(page, "Wishlist")).toHaveText("Wishlist1");
  await expect(sampleTab(page, "To Do")).toHaveText("To Do3");
  await expect(
    page.getByRole("button", { name: "Try free enrollment" }),
  ).toHaveCount(0);
  await sampleTab(page, "To Do").click();
  await expect(
    page.getByRole("heading", { name: "Introduction to Web Accessibility" }),
  ).toHaveCount(1);
  await sampleTab(page, "Wishlist").click();
  await page.getByRole("link", { name: "Request access" }).click();
  await expect(page).toHaveURL(/#\/contact$/);
});

test("wishlist removal reaches an actionable empty state and refresh clears sample changes", async ({
  page,
}) => {
  await openSample(page);
  await sampleTab(page, "Wishlist").click();
  await page.getByRole("button", { name: /^Remove Introduction/ }).click();
  await page.getByRole("button", { name: /^Remove Project/ }).click();
  await expect(
    page.getByRole("heading", { name: "Make room for your next skill." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore courses" }),
  ).toHaveAttribute("href", "#/courses");
  await page.getByRole("button", { name: "Reset sample" }).click();
  await expect(sampleTab(page, "Wishlist")).toHaveText("Wishlist2");
  await expect(sampleTab(page, "To Do")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Explore sample activity" }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("unknown Activity subroutes show the missing-page view", async ({
  page,
}) => {
  await page.goto("/#/activity/unknown");
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});

test("Activity signed-out and sample views have no automated WCAG A or AA violations", async ({
  page,
}) => {
  await page.goto("/#/activity");
  const audit = async () => {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  };
  await audit();
  await page.getByRole("button", { name: "Explore sample activity" }).click();
  await audit();
  await page.getByRole("button", { name: "Resume" }).click();
  await audit();
  for (const view of ["Completed", "Wishlist"]) {
    await sampleTab(page, view).click();
    await audit();
  }
});
