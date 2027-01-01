export type ThemeName = "office" | "club";

const KEY = "bw-theme";

export function readTheme(): ThemeName {
  try {
    return localStorage.getItem(KEY) === "club" ? "club" : "office";
  } catch {
    return "office";
  }
}

export function saveTheme(theme: ThemeName) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // The choice still applies for this visit.
  }
}

export function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === "club" ? "dark" : "light";
}
