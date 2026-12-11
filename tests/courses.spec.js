import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [360, 768, 1440]) {
  test(`Courses navigation opens the stack browser with carousel above the header at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Open menu" });
    if (await menu.isVisible()) await menu.click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Courses", exact: true })
      .click();
    await expect(page).toHaveURL(/#\/courses$/);
    await expect(page.locator("main")).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const slider = page.getByRole("region", { name: "Featured courses" });
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toHaveCSS("clip-path", "inset(50%)");
    const header = page.locator(".site-header");
    const sliderBox = await slider.boundingBox();
    const headerBox = await header.boundingBox();
    expect(sliderBox.y + sliderBox.height).toBeLessThan(headerBox.y);
    await slider.getByRole("button", { name: "Next course" }).click();
    await expect(slider.getByRole("heading")).toHaveText("MERN Stack");
    await slider.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(slider.getByRole("heading")).toHaveText("MEAN Stack");
    await slider.getByRole("button", { name: "Show Full Stack" }).click();
    await expect(slider.getByRole("heading")).toHaveText("Full Stack");
    await skip.focus();
    await expect(skip).toHaveCSS("clip-path", "none");
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();

    const selection = page.getByRole("region", { name: "Course selection" });
    await expect(selection.getByRole("heading")).toHaveText([
      "MEAN Stack",
      "MERN Stack",
      "Full Stack",
    ]);
    await expect(selection.getByRole("article")).toHaveCount(3);
    const mean = selection.getByRole("button", { name: "MEAN Stack" });
    await mean.click();
    for (const name of ["MongoDB", "Express.js", "Angular", "Node.js"]) {
      const subcourse = selection.getByRole("button", { name, exact: true });
      await subcourse.focus();
      await page.keyboard.press(name === "Angular" ? "Space" : "Enter");
      await expect(
        selection
          .getByRole("region", { name: "Course content" })
          .getByRole("heading"),
      ).toHaveText(`Introduction to ${name}`);
      await expect(
        selection.getByRole("button", { pressed: true }),
      ).toHaveCount(1);
      await expect(subcourse).toBeFocused();
    }
    await mean.click();
    await expect(selection.getByRole("list")).toBeHidden();
    await mean.focus();
    await page.keyboard.press("Enter");
    await expect(selection.getByRole("list")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(async () => Math.round((await header.boundingBox()).y))
      .toBe(0);
    if (await menu.isVisible()) {
      await menu.click();
      const navigationBox = await page
        .getByRole("navigation", { name: "Main" })
        .boundingBox();
      expect(navigationBox.y).toBeGreaterThanOrEqual(
        (await header.boundingBox()).height - 2,
      );
      await page.getByRole("button", { name: "Close menu" }).click();
    }
    await page.screenshot({
      path: `tmp/courses-selected-${width}.png`,
      fullPage: true,
    });
  });
}

test("Courses search matches stack and subcourse names and hides unrelated content", async ({
  page,
}) => {
  await page.goto("/#/courses");
  const search = page.getByRole("searchbox", { name: "Search courses" });
  const selection = page.getByRole("region", { name: "Course selection" });
  await search.fill(" Angular ");
  await expect(selection.getByRole("status")).toHaveText("1 course");
  await expect(
    selection.getByRole("button", { name: "MEAN Stack" }),
  ).toHaveAttribute("aria-expanded", "true");
  await selection.getByRole("button", { name: "Angular", exact: true }).click();
  await expect(
    selection.getByRole("heading", { name: "Introduction to Angular" }),
  ).toBeVisible();
  await search.fill("MERN");
  await expect(selection.getByRole("article")).toHaveCount(1);
  await expect(selection.getByRole("heading")).toHaveText("MERN Stack");
  await expect(
    selection.getByRole("region", { name: "Course content" }),
  ).toHaveCount(0);
  await search.fill("unknown course");
  await expect(selection.getByRole("status")).toHaveText("0 courses");
  await expect(
    selection.getByRole("heading", { name: "No courses found." }),
  ).toBeVisible();
  await selection.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  await expect(selection.getByRole("status")).toHaveText("3 courses");
});

test("Courses selection has no automated WCAG A or AA violations", async ({
  page,
}) => {
  await page.goto("/#/courses");
  const selection = page.getByRole("region", { name: "Course selection" });
  await selection.getByRole("button", { name: "MEAN Stack" }).click();
  await selection.getByRole("button", { name: "MongoDB" }).click();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});
