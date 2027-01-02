import { interpret, type InterpretInput, type InterpretKind } from "./interpret";
import type { Alternative } from "./inference";

export interface ExplainableCard {
  title: string;
  variable: string;
  alpha: number;
  pValue: number;
  intervalRows?: Array<Array<string | number>>;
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
  intervalOnly?: boolean;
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

function intervalEnds(card: ExplainableCard): { lower?: number; upper?: number } {
  const row = card.intervalRows?.[0];
  if (!row) return {};
  const lower = typeof row[0] === "number" ? row[0] : undefined;
  const upper = typeof row[1] === "number" ? row[1] : undefined;
  return { lower, upper };
}

export function explainCard(card: ExplainableCard, digits: number, language: "en" | "es" = "en"): string[] {
  const recipe = card.recipe;
  const kind = (recipe?.proc as InterpretKind | undefined) ?? TITLE_KIND[card.title] ?? "one-mean";
  const { lower, upper } = intervalEnds(card);
  const input: InterpretInput = {
    kind,
    variable: recipe?.mode === "summary" ? (card.variable || "the population") : (recipe?.column || card.variable),
    variable2: recipe?.column2 || recipe?.group || undefined,
    success: recipe?.success || undefined,
    level: Number(recipe?.level ?? 0.95),
    alpha: card.alpha,
    pValue: card.intervalOnly || recipe?.goal === "interval" ? undefined : card.pValue,
    lower,
    upper,
    nullValue: recipe ? Number(recipe.nullValue) : undefined,
    alternative: recipe?.alt,
    digits,
    language,
  };
  if (kind === "paired" && recipe?.column && recipe.column2) {
    input.variable = `${recipe.column} − ${recipe.column2}`;
  }
  return interpret(input);
}
