import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("PDF chatbot cites supported answers and preserves questions for retry", async ({
  page,
}) => {
  await page.route("**/api/chatbot/ask", async (route) => {
    const question = route.request().postDataJSON().question;
    if (question === "What courses can I take?") {
      await route.fulfill({
        status: 503,
        json: { message: "Unable to answer right now. Try again." },
      });
      return;
    }
    await route.fulfill({
      json: {
        answer: "Signed-in learners can enroll in free courses.",
        pages: [2],
      },
    });
  });
  await page.goto("/#/home");
  const launcher = page.getByRole("button", {
    name: "LMS chatbot",
    exact: true,
  });
  await launcher.click();
  const input = page.getByRole("textbox", { name: "Your question" });
  await expect(input).toBeFocused();
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a question");
  await input.fill("What courses can I take?");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByRole("alert")).toContainText("Unable to answer");
  await expect(input).toHaveValue("What courses can I take?");
  await input.fill("Can I enroll in a free course?");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(page.getByRole("log")).toContainText(
    "Signed-in learners can enroll in free courses.",
  );
  await expect(
    page.getByRole("link", { name: "LMSPrd.pdf, page 2" }),
  ).toHaveAttribute("href", "/api/chatbot/source#page=2");
  await page.keyboard.press("Escape");
  await expect(launcher).toBeFocused();
});

for (const width of [360, 768, 1440]) {
  test(`PDF chatbot fits and has no automated accessibility violations at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/#/home");
    await page.getByRole("button", { name: "LMS chatbot" }).click();
    await expect(
      page.getByRole("heading", { name: "LMS chatbot" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const violations = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.violations.map(({ id }) => id)).toEqual([]);
  });
}
