import { MENUS } from "../ui/menus";
import type { AnalysisRecipe } from "./project";

export interface SharedAnalysis {
  format: "bw-project";
  schemaVersion: 2;
  datasetSlug?: string;
  recipes: AnalysisRecipe[];
}

function isOption(value: unknown): value is string | number | boolean | null {
  return value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function validRecipe(value: unknown): value is AnalysisRecipe {
  if (!value || typeof value !== "object") return false;
  const recipe = value as Partial<AnalysisRecipe>;
  if (typeof recipe.id !== "string" || !recipe.id || recipe.id.length > 40) return false;
  if (!recipe.options || typeof recipe.options !== "object" || Array.isArray(recipe.options)) return false;
  return Object.values(recipe.options).every(isOption);
}

export function encodeAnalysisLink(recipe: AnalysisRecipe, datasetSlug?: string): string {
  const payload: SharedAnalysis = {
    format: "bw-project",
    schemaVersion: 2,
    datasetSlug,
    recipes: [recipe],
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeAnalysisLink(token: string): SharedAnalysis | null {
  try {
    if (!token || token.length > 4000) return null;
    const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SharedAnalysis> & { columns?: unknown; rows?: unknown };
    if (parsed.format !== "bw-project" || parsed.schemaVersion !== 2) return null;
    if (parsed.columns != null || parsed.rows != null) return null;
    if (!Array.isArray(parsed.recipes) || parsed.recipes.length !== 1 || !validRecipe(parsed.recipes[0])) return null;
    if (parsed.datasetSlug != null && (typeof parsed.datasetSlug !== "string" || parsed.datasetSlug.length > 80)) return null;
    return {
      format: "bw-project",
      schemaVersion: 2,
      datasetSlug: parsed.datasetSlug,
      recipes: parsed.recipes,
    };
  } catch {
    return null;
  }
}

export function analysisSteps(recipe: AnalysisRecipe, datasetName: string): string {
  const proc = typeof recipe.options.proc === "string" ? recipe.options.proc : recipe.id;
  let menu = "Describe";
  let label = proc;
  for (const group of MENUS) {
    const item = group.items.find((entry) => entry.proc === proc || entry.id === proc);
    if (item) {
      menu = group.label;
      label = item.label;
      break;
    }
  }
  const settings = Object.entries(recipe.options)
    .filter(([, value]) => value !== null && value !== "" && value !== false)
    .map(([key, value]) => `${key}: ${String(value)}`);
  return [
    `1. Open ${datasetName}.`,
    `2. Choose ${menu} > ${label}.`,
    settings.length ? `3. Use these settings: ${settings.join("; ")}.` : "3. Use the default settings.",
    "4. Compute or view the result.",
  ].join("\n");
}
