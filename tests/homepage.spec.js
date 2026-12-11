import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [360, 768, 1440]) {
  test(`homepage MEAN subcourses expand and collapse with mouse and keyboard at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const slider = page.getByRole("region", { name: "Featured courses" });
    await expect(slider.getByRole("heading")).toHaveText("MEAN Stack");
    await slider.getByRole("button", { name: "Next course" }).click();
    await expect(slider.getByRole("heading")).toHaveText("MERN Stack");
    await slider.getByRole("button", { name: "Previous course" }).click();
    await expect(slider.getByRole("heading")).toHaveText("MEAN Stack");
    await slider.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(slider.getByRole("heading")).toHaveText("Full Stack");
    await page.keyboard.press("ArrowRight");
    await expect(slider.getByRole("heading")).toHaveText("MEAN Stack");
    await slider.getByRole("button", { name: "Show MERN Stack" }).focus();
    await page.keyboard.press("Enter");
    await expect(slider.getByRole("heading")).toHaveText("MERN Stack");
    await expect(
      slider.getByRole("button", { name: "Show MERN Stack" }),
    ).toHaveAttribute("aria-current", "true");
    await slider.getByRole("button", { name: "Show MEAN Stack" }).click();
    await expect(slider.getByRole("heading")).toHaveText("MEAN Stack");
    const section = page.getByRole("region", { name: "Course", exact: true });
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "MEAN Stack",
      "MERN Stack",
      "Full Stack",
    ]);
    const toggle = section.getByRole("button", { name: "MEAN Stack" });
    const subcourses = section.getByRole("list");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(subcourses).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(subcourses.getByRole("listitem")).toHaveText([
      "MongoDB",
      "Express.js",
      "Angular",
      "Node.js",
    ]);
    const content = section.getByRole("region", { name: "Course content" });
    await expect(content).toContainText("select a subcourse");
    const mongodb = subcourses.getByRole("button", { name: "MongoDB" });
    await mongodb.click();
    await expect(content.getByRole("heading")).toHaveText(
      "Introduction to MongoDB",
    );
    await expect(mongodb).toHaveAttribute("aria-pressed", "true");
    await expect(mongodb).toBeFocused();
    await page.keyboard.press("Tab");
    const express = subcourses.getByRole("button", { name: "Express.js" });
    await expect(express).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(content.getByRole("heading")).toHaveText(
      "Introduction to Express.js",
    );
    await expect(mongodb).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Tab");
    const angular = subcourses.getByRole("button", { name: "Angular" });
    await expect(angular).toBeFocused();
    await page.keyboard.press("Space");
    await expect(content.getByRole("heading")).toHaveText(
      "Introduction to Angular",
    );
    await expect(express).toHaveAttribute("aria-pressed", "false");
    const node = subcourses.getByRole("button", { name: "Node.js" });
    await node.click();
    await expect(content.getByRole("heading")).toHaveText(
      "Introduction to Node.js",
    );
    await expect(angular).toHaveAttribute("aria-pressed", "false");
    await expect(subcourses.getByRole("button", { pressed: true })).toHaveCount(
      1,
    );
    await expect(node).toHaveAttribute("aria-pressed", "true");
    await expect(node).toHaveCSS("background-color", "rgb(255, 225, 124)");
    await expect(mongodb).toHaveCSS("background-color", "rgb(255, 255, 255)");
    if (width === 1440) {
      const result = await new AxeBuilder({ page })
        .include('[aria-labelledby="home-course-heading"]')
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(result.violations).toEqual([]);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await toggle.click();
    await expect(subcourses).toBeHidden();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(subcourses).toBeVisible();
    await expect(node).toHaveAttribute("aria-pressed", "true");
    await expect(content.getByRole("heading")).toHaveText(
      "Introduction to Node.js",
    );
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(subcourses).toBeHidden();
    await expect(toggle).toBeFocused();
  });
}

for (const width of [360, 768, 1440]) {
  test(`homepage content and navigation fit at ${width} CSS pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Build skills. Go further." }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);

    if (width < 791) {
      const menu = page.getByRole("button", { name: "Open menu" });
      await menu.focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("button", { name: "Close menu" }),
      ).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Open menu" }),
      ).toBeFocused();
      await menu.click();
    }

    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Contact Us" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Contact Us" }),
    ).toBeVisible();
    await expect(page.locator("main")).toBeFocused();
    await expect(
      page.getByRole("link", { name: "support@learnbolt.example" }),
    ).toHaveAttribute("href", "mailto:support@learnbolt.example");
    await expect(
      page.getByText("This preview shows a sample address.", { exact: false }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    for (const module of ["Courses", "Registration"]) {
      if (width < 791) {
        await page.getByRole("button", { name: "Open menu" }).click();
      }
      await page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name: module, exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: module, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  });
}

test("existing sample course details show their price and support link", async ({
  page,
}) => {
  await page.goto("/#/courses/building-rest-apis");
  await expect(page.getByRole("heading", { name: "$59 USD" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Lesson outline" }),
  ).toBeVisible();
  await page
    .getByRole("main")
    .getByRole("link", { name: "Contact Us" })
    .click();
  await expect(page.getByRole("heading", { name: "Contact Us" })).toBeVisible();
});

test("hero trial link opens the registration form", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Start Free Trial" })
    .first()
    .click();
  await expect(page).toHaveURL(/#\/registration$/);
  for (const name of ["Full name", "Email address", "Course", "Location"]) {
    await expect(
      page.getByRole("textbox", { name, exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("button", { name: "Submit", exact: true }),
  ).toBeVisible();
});

test("keyboard users can skip navigation, pause the marquee, and follow a section link", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("button", { name: "Pause brand marquee" }).click();
  await expect(page.locator(".marquee-track")).toHaveCSS(
    "animation-play-state",
    "paused",
  );
  await page.getByRole("link", { name: "How it works", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "How it works." }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

for (const route of ["home", "courses", "registration", "contact"]) {
  test(`${route} has no automated WCAG A or AA violations`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/#/${route}`);
    await page.evaluate(() => document.fonts.ready);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  });
}
