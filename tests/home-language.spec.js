import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ locale: "fr-FR" });

const selector = "#home-language";
const savedLanguage = "learnbolt.home-language";
const germanPack = /\/de(?:[-.][\w-]+)?\.json(?:\?.*)?$/;

test("English is the first visit default and locale names stay in their own scripts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const language = page.getByRole("combobox", { name: "Language" });
  await expect(language).toHaveValue("en");
  await expect(language.locator("option")).toHaveText([
    "English",
    "العربية",
    "Deutsch",
    "繁體中文",
  ]);
  await expect(
    page.getByRole("heading", { name: "Build skills. Go further." }),
  ).toBeVisible();
  await language.focus();
  await language.selectOption("de");
  await expect(language).toHaveCount(0);
  const german = page.getByRole("combobox", { name: "Sprache" });
  await expect(german).toBeFocused();
  await expect(page).toHaveTitle("Lernportal | Learnbolt");
  await expect(
    page.getByRole("heading", {
      name: "Baue Kompetenzen auf. Komm weiter.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Startseite" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Nach oben/ })).toBeVisible();

  await page.reload();
  await expect(german).toHaveValue("de");
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Kontakt", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Contact Us" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(selector)).toHaveCount(0);
  await page.goto("/#/home/how-it-works");
  await expect(german).toHaveValue("de");
  await expect(page.getByRole("heading", { name: "So geht’s" })).toBeFocused();
  await german.selectOption("en");
  await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue(
    "en",
  );
});

for (const width of [360, 768, 1440]) {
  test(`language switches, focus, and homepage controls work at ${width} CSS pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const language = page.locator(selector);
    await language.focus();
    await page.keyboard.press("ArrowDown");
    await expect(language).toHaveValue("ar");
    await expect(language).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const carousel = page.getByRole("region", { name: "الدورات المميّزة" });
    await carousel.getByRole("button", { name: "الدورة التالية" }).click();
    await expect(carousel.getByRole("heading")).toHaveText("MERN Stack");
    const stack = page.getByRole("button", { name: "MEAN Stack", exact: true });
    await stack.focus();
    await page.keyboard.press("Space");
    await page.getByRole("button", { name: "MongoDB", exact: true }).click();
    await expect(
      page.getByRole("region", { name: "محتوى الدورة" }),
    ).toContainText("MongoDB");

    const chat = page.getByRole("button", { name: "مساعد محادثة LMS" });
    await chat.click();
    await expect(page.getByRole("textbox", { name: "سؤالك" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(chat).toBeFocused();
    if (width < 1280) {
      const menu = page.getByRole("button", { name: "فتح القائمة" });
      await menu.focus();
      await page.keyboard.press("Enter");
      await expect(
        page.getByRole("navigation", { name: "التنقل الرئيسي" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    }

    for (const code of ["ar", "de", "zh-Hant", "en"]) {
      await language.selectOption(code);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
      await expect(
        page.locator(
          'main span[lang="en"], .site-header span[lang="en"], .site-footer span[lang="en"]',
        ),
      ).toHaveCount(0);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(violations).toEqual([]);
    }
    await expect(carousel).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Featured courses" })
        .getByRole("heading"),
    ).toHaveText("MERN Stack");
    await expect(stack).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("region", { name: "Course content" }),
    ).toContainText("Introduction to MongoDB");
    await page.getByRole("button", { name: "Copy Learnbolt link" }).click();
    await expect(page.locator(".share-status")).not.toBeEmpty();
  });
}

test("a failed language pack preserves the current language and can be retried", async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, "unsupported"),
    savedLanguage,
  );
  await page.route(germanPack, (route) =>
    route.request().resourceType() === "fetch"
      ? route.abort()
      : route.fallback(),
  );
  await page.goto("/");
  await expect(page.locator(selector)).toHaveValue("en");
  await page.locator(selector).selectOption("de");
  await expect(
    page.getByText("Unable to change language. Try again."),
  ).toBeVisible();
  await expect(page.locator(selector)).toHaveValue("en");
  expect(
    await page.evaluate((key) => localStorage.getItem(key), savedLanguage),
  ).toBe("unsupported");
  await page.unroute(germanPack);
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator(selector)).toHaveValue("de");
  await expect(page.locator(selector)).toBeFocused();
});

test("missing messages fall back to marked English and storage failure permits switching", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("Access denied");
      },
    });
  });
  await page.route(germanPack, async (route) => {
    if (route.request().resourceType() !== "fetch") return route.fallback();
    const response = await route.fetch();
    const json = await response.json();
    delete json["Build skills."];
    await route.fulfill({ response, json });
  });
  await page.goto("/");
  await page.locator(selector).selectOption("de");
  await expect(page.locator("h1 [lang=en]")).toHaveText("Build skills.");
  await expect(page.locator("h1")).toContainText("Komm weiter.");
  await page.reload();
  await expect(page.locator(selector)).toHaveValue("en");
});
