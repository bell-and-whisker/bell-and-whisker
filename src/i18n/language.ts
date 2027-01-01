export type Language = "en" | "es";

const KEY = "bw-language";

/** Set to true only after a person has reviewed the Spanish strings. */
export const TRANSLATION_REVIEWED = false;

export function readLanguage(): Language {
  try {
    return localStorage.getItem(KEY) === "es" ? "es" : "en";
  } catch {
    return "en";
  }
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // The choice still applies for this visit.
  }
}

export function applyDocumentLanguage(language: Language) {
  document.documentElement.lang = language;
}
