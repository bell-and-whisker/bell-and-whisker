import type { Alternative } from "../stats/inference";
import type { InterpretKind, ProcedureResult } from "./types";

export interface InterpretationSource {
  title: string;
  variable: string;
  alpha: number;
  pValue: number;
  lower?: number;
  upper?: number;
  intervalOnly?: boolean;
  recipe?: {
    proc: string;
    column: string;
    column2: string;
    group: string;
    success: string;
    alt: Alternative;
    level: string;
    nullValue: string;
    mode?: string;
    goal?: string;
  };
}

const TITLE_KIND: Record<string, InterpretKind> = {
  "One Proportion": "one-prop",
  "Two Proportions": "two-prop",
  "One Mean": "one-mean",
  "Two Means": "two-means",
  "Paired Differences": "paired",
  "Chi-Square Goodness-of-Fit": "gof",
  "Chi-Square Independence": "independence",
  "One-Way ANOVA": "anova",
};

/** Build the typed interpretation result from labels and computed values already on the card. */
export function interpretationFromCard(card: InterpretationSource): ProcedureResult {
  const recipe = card.recipe;
  const kind = (recipe?.proc as InterpretKind | undefined) ?? TITLE_KIND[card.title] ?? "one-mean";
  let variable = recipe?.mode === "summary" ? (card.variable || "the population") : (recipe?.column || card.variable);
  if (kind === "paired" && recipe?.column && recipe.column2) variable = `${recipe.column} − ${recipe.column2}`;
  const variable2 = kind === "independence" || kind === "anova"
    ? (recipe?.group || recipe?.column2 || undefined)
    : (recipe?.column2 || recipe?.group || undefined);
  const base = {
    variable,
    variable2,
    success: recipe?.success || undefined,
    level: Number(recipe?.level ?? 0.95),
    alpha: card.alpha,
  };
  const pValue = card.intervalOnly || recipe?.goal === "interval" ? undefined : card.pValue;
  const nullValue = recipe ? Number(recipe.nullValue) : undefined;
  switch (kind) {
    case "one-prop":
      return { ...base, proc: "one-prop", lower: card.lower, upper: card.upper, pValue, nullValue, alternative: recipe?.alt };
    case "two-prop":
      return { ...base, proc: "two-prop", lower: card.lower, upper: card.upper, pValue, alternative: recipe?.alt };
    case "one-mean":
      return { ...base, proc: "one-mean", lower: card.lower, upper: card.upper, pValue, nullValue, alternative: recipe?.alt };
    case "two-means":
      return { ...base, proc: "two-means", lower: card.lower, upper: card.upper, pValue, alternative: recipe?.alt };
    case "paired":
      return { ...base, proc: "paired", lower: card.lower, upper: card.upper, pValue, nullValue, alternative: recipe?.alt };
    case "gof":
      return { ...base, proc: "gof", pValue };
    case "independence":
      return { ...base, proc: "independence", pValue };
    case "anova":
      return { ...base, proc: "anova", pValue };
    case "slope":
      return { ...base, proc: "slope", lower: card.lower, upper: card.upper, pValue, alternative: recipe?.alt };
    case "correlation":
      return { ...base, proc: "correlation", r: Number.NaN };
  }
}
