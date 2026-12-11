---
name: language-translator
description: Translate or review LMS interface copy and localization catalogs between languages. Use for adding homepage locales, updating translated strings, checking translation coverage, or reviewing locale-specific wording and layout.
---

# Language Translator

Read the [homepage language specification](../../specs/SelectLanaguage.md) for the supported locale variants, approved translation scope, and English default. Use English as the canonical source for the homepage. For a separate translation request, use the user's supplied source text and target language or locale.

## Translate in context

1. Read where the string appears and identify its job. A button, status, screen-reader label, and course description may need different phrasing even if they share English wording. Translate complete messages so each language can choose its own word order and plural forms.
2. Use natural, concise wording for the destination locale. Reuse established terms for concepts such as courses, enrollment, and progress. Keep related actions consistent across components. Use the specified native labels for the language selector.
3. Preserve message keys, placeholder names, plural constructs, markup, URLs, and identifiers. Keep proper names and approved course or technology names intact where required. Keep prices and dates as values passed to locale-aware formatters. For example, a translation may move `{courseName}` within a sentence while preserving the token exactly.
4. Handle the locale's script and writing direction. For right-to-left content, check mixed-direction text such as `Node.js`, prices, URLs, and learner names. Use direction isolation in the interface where needed and preserve the text values.

## Verify before marking a locale ready

- Compare target message keys and placeholders with the canonical catalog. Flag missing, extra, empty, or outdated entries. Inspect intentional English matches, such as a brand name, in context.
- Review navigation, buttons, status messages, and accessible labels in their rendered locations. Check narrow layouts and representative messages containing links, plurals, and dynamic values. Report which locales and checks you actually verified.
- Flag terminology or regional usage that still needs a fluent reviewer. Keep draft translations available for review and add a locale to the dropdown only after its homepage coverage and native label pass review.
