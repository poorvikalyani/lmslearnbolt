import { createContext, useContext } from "react";
import { homeLocales } from "./home-locales.js";

export const defaultLanguage = "en";
export const preferenceKey = "learnbolt.home-language";

const packs = import.meta.glob("./messages/*.json", {
  eager: true,
  import: "default",
  query: "?url&no-inline",
});

export const availableLanguages = homeLocales.filter(
  ({ code }) =>
    code === defaultLanguage || Object.hasOwn(packs, `./messages/${code}.json`),
);

export async function loadMessages(code, signal) {
  if (code === defaultLanguage) return {};
  const response = await fetch(packs[`./messages/${code}.json`], { signal });
  if (!response.ok) throw new Error("Failed to load homepage messages.");
  const messages = await response.json();
  if (!messages || typeof messages !== "object" || Array.isArray(messages)) {
    throw new Error("Invalid homepage messages.");
  }
  return messages;
}

export function readPreference() {
  try {
    const saved = localStorage.getItem(preferenceKey);
    return availableLanguages.some(({ code }) => code === saved)
      ? saved
      : defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

export function createCopy(locale, messages = {}) {
  function hasTranslation(source) {
    return (
      Object.hasOwn(messages, source) &&
      typeof messages[source] === "string" &&
      messages[source].trim() !== ""
    );
  }

  function text(source, values = {}) {
    const translated = hasTranslation(source) ? messages[source] : source;
    return translated.replace(
      /\{(\w+)\}/g,
      (token, key) => values[key] ?? token,
    );
  }

  return {
    locale,
    direction:
      homeLocales.find(({ code }) => code === locale)?.direction ?? "ltr",
    text,
    fallbackLanguage: (source) =>
      locale !== defaultLanguage && !hasTranslation(source)
        ? defaultLanguage
        : undefined,
  };
}

export const englishCopy = createCopy(defaultLanguage);
export const HomeCopy = createContext(englishCopy);

export function useHomeCopy() {
  return useContext(HomeCopy);
}
