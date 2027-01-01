import type { Page } from "@playwright/test";

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];

export async function useLocale(page: Page, locale: Locale) {
  await page.addInitScript((lang) => {
    localStorage.setItem("bw-language", lang);
  }, locale);
}

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Match the English label or its Spanish translation. */
export function either(en: string, es: string) {
  return new RegExp(`^(?:${escape(en)}|${escape(es)})$`);
}

export const UI = {
  workspace: either("Workspace", "Espacio de trabajo"),
  describe: either("Describe", "Describir"),
  relationships: either("Relationships", "Relaciones"),
  inference: either("Inference", "Inferencia"),
  probability: either("Probability", "Probabilidad"),
  simulate: either("Simulate", "Simular"),
  histogram: either("Histogram", "Histograma"),
  boxplot: either("Boxplot", "Diagrama de caja"),
  summary: either("Summary Measures", "Medidas de resumen"),
  oneMean: either("One Mean", "Una media"),
  compute: either("Compute", "Calcular"),
  skip: either("Skip to main content", "Saltar al contenido principal"),
  menus: either("Main task menus", "Menús principales"),
  results: either("Results", "Resultados"),
  analyze: either("Analyze", "Analizar"),
};
