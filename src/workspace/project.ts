import type { InferenceRecipe } from "../ui/InferencePanel";

export interface AnalysisRecipe {
  id: string;
  options: Record<string, string | number | boolean | null>;
}

export interface ProjectFileV1 {
  format: "bw-project";
  schemaVersion: 1;
  datasetName?: string;
  datasetSlug?: string;
  columns: string[];
  rows: string[][];
}

export interface ProjectFileV2 extends Omit<ProjectFileV1, "schemaVersion"> {
  schemaVersion: 2;
  recipes: AnalysisRecipe[];
}

export function recipeColumns(recipe: AnalysisRecipe): string[] {
  const names = ["column", "x", "y", "group", "column2"];
  return names.map((key) => recipe.options[key]).filter((value): value is string => typeof value === "string" && value.length > 0);
}

export function missingRecipeColumn(recipe: AnalysisRecipe, columns: string[]): string | null {
  return recipeColumns(recipe).find((name) => !columns.includes(name)) ?? null;
}

export function inferenceRecipeFromOptions(options: AnalysisRecipe["options"]): InferenceRecipe {
  return {
    proc: String(options.proc) as InferenceRecipe["proc"],
    mode: options.mode === "summary" ? "summary" : "data",
    column: String(options.column ?? ""),
    column2: String(options.column2 ?? ""),
    group: String(options.group ?? ""),
    success: String(options.success ?? ""),
    alt: options.alt === "less" || options.alt === "greater" ? options.alt : "two",
    level: String(options.level ?? "0.95"),
    nullValue: String(options.nullValue ?? "0"),
    pooled: options.pooled === true,
    useZ: options.useZ === true,
    sigma: String(options.sigma ?? "1"),
    sigma2: String(options.sigma2 ?? "1"),
    tukey: options.tukey === true,
    alpha: String(options.alpha ?? "0.05"),
    summary: String(options.summary ?? ""),
    layout: options.layout === "stacked" ? "stacked" : "columns",
    group1: String(options.group1 ?? ""),
    group2: String(options.group2 ?? ""),
    where: String(options.where ?? ""),
    goal: options.goal === "interval" ? "interval" : "test",
  };
}

export function parseProject(text: string): ProjectFileV1 | ProjectFileV2 {
  const parsed = JSON.parse(text) as Partial<ProjectFileV2>;
  if (parsed.format !== "bw-project" || !Array.isArray(parsed.columns) || !Array.isArray(parsed.rows)) {
    throw new Error("This file is not a Bell and Whisker project.");
  }
  if (parsed.schemaVersion === 2) {
    return {
      format: "bw-project",
      schemaVersion: 2,
      datasetName: parsed.datasetName,
      datasetSlug: parsed.datasetSlug,
      columns: parsed.columns,
      rows: parsed.rows,
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : [],
    };
  }
  if (parsed.schemaVersion === 1 || parsed.schemaVersion == null) {
    return {
      format: "bw-project",
      schemaVersion: 1,
      datasetName: parsed.datasetName,
      datasetSlug: parsed.datasetSlug,
      columns: parsed.columns,
      rows: parsed.rows,
    };
  }
  throw new Error("This project file version is not supported.");
}
