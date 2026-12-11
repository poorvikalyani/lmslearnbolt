# Homepage language selection

## Learner experience

- Add a labeled **Language** dropdown to the shared header when viewing the homepage (`#/home`, its section links, or the default URL). Keep it visible and usable on mobile.
- On the first visit, show **English** even if the browser prefers another language. List each option in its own language and script. Keep English at the top so visitors can always find it again.
- Apply a selection immediately, without reloading or navigating. Update the page title, document language and direction, and visible and accessible text together. Keep keyboard focus on the selector and preserve the current scroll position and open controls where possible.
- Remember the choice in the current browser across refreshes and return visits. If storage is unavailable, let visitors switch languages for the current session. An invalid or unsupported saved value falls back to English.

## What to translate

- Translate all LMS-authored homepage copy, including the header, mobile menu, footer, hero, dashboard preview, course carousel and explorer, testimonials, and calls to action. Include navigation, course descriptions, approved localized course titles, image alternative text, screen-reader labels, and text for loading, empty, success, and error states.
- Translate the chatbot interface and fixed messages shown on the homepage, including its launcher, labels, prompts, and error messages. Keep learner input, generated answers, and quoted PDF passages in the language in which they were entered or produced. Mark source-language passages when their language is known.
- Preserve names, brands, technology names, links, and identifiers where appropriate. Format displayed numbers, dates, and prices for the selected locale while preserving the price amount and currency. Preserve course IDs, destinations, and LMS-01 catalog and access behavior under LMS-02.
- Use the saved preference when returning to the homepage. Other routes, lesson materials, and account-level or cross-device language preferences are outside this release.

## Supported languages

The dropdown contains these four options. Use the locale code as the stored value and the native name as the visible option text.

| Locale  | Dropdown label | Direction |
| ------- | -------------- | --------- |
| en      | English        | LTR       |
| ar      | العربية        | RTL       |
| de      | Deutsch        | LTR       |
| zh-Hant | 繁體中文       | LTR       |

## Translation workflow

Use the [Language Translator skill](../skills/language-translator/SKILL.md) to draft and maintain translations. Use English as the canonical homepage source and ship reviewed messages with the application. The dropdown reads those messages locally.

Check message keys and placeholders against English before shipping. If a message is missing at runtime, display its English text and mark the language change for assistive technology. If a whole language pack fails to load, keep the last usable language, retain its selected value, and show a retryable status. Save the new choice only after the switch succeeds.

## Acceptance checks

| Scenario                | Expected result                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First visit             | With no saved choice and a non-English browser preference, the homepage and selector show English.                                                                          |
| Options and persistence | Options use the native names above. A visitor can switch to another language, refresh, leave and return, and switch back to English.                                        |
| Homepage coverage       | The main page, shared shell, carousel, course explorer, and fixed chatbot messages update together, including the title and accessible labels.                              |
| Locale and layout       | Check all four languages at 360, 768, and 1440 CSS pixels. Check for clipped controls, missing glyphs, and page-level horizontal scrolling.                                 |
| Mouse and keyboard      | Make the same selection by mouse and keyboard. Check Tab order, visible focus, arrow navigation, Enter and Escape as supported by the control. Run the existing axe checks. |
| Fallbacks               | Exercise absent or invalid storage, a missing message, and a failed language-pack load. Confirm a usable page and a working selector.                                       |
| Existing homepage flows | After switching languages, exercise navigation, carousel and course selection, footer actions, and chatbot opening and closing.                                             |
