import type { Alternative } from "./inference";
import { interpretResult, unitFor } from "../results/templates";
import type { InterpretKind, ProcedureResult } from "../results/types";

export type { InterpretKind };
export { unitFor };

export interface InterpretInput {
  kind: InterpretKind;
  variable: string;
  variable2?: string;
  success?: string;
  level: number;
  alpha: number;
  pValue?: number;
  estimate?: number;
  lower?: number;
  upper?: number;
  nullValue?: number;
  alternative?: Alternative;
  r?: number;
  digits?: number;
  language?: "en" | "es";
}

/** Compatibility wrapper. Templates read the typed result built from these inputs. */
export function interpret(input: InterpretInput): string[] {
  return interpretResult(resultFromInput(input));
}

export function resultFromInput(input: InterpretInput): ProcedureResult {
  const base = {
    variable: input.variable,
    variable2: input.variable2,
    success: input.success,
    level: input.level,
    alpha: input.alpha,
    digits: input.digits,
    language: input.language,
  };
  switch (input.kind) {
    case "one-prop":
      return { ...base, proc: "one-prop", lower: input.lower, upper: input.upper, pValue: input.pValue, nullValue: input.nullValue, alternative: input.alternative };
    case "two-prop":
      return { ...base, proc: "two-prop", lower: input.lower, upper: input.upper, pValue: input.pValue, alternative: input.alternative };
    case "one-mean":
      return { ...base, proc: "one-mean", lower: input.lower, upper: input.upper, pValue: input.pValue, nullValue: input.nullValue, alternative: input.alternative };
    case "two-means":
      return { ...base, proc: "two-means", lower: input.lower, upper: input.upper, pValue: input.pValue, alternative: input.alternative };
    case "paired":
      return { ...base, proc: "paired", lower: input.lower, upper: input.upper, pValue: input.pValue, nullValue: input.nullValue, alternative: input.alternative };
    case "gof":
      return { ...base, proc: "gof", pValue: input.pValue };
    case "independence":
      return { ...base, proc: "independence", pValue: input.pValue };
    case "anova":
      return { ...base, proc: "anova", pValue: input.pValue };
    case "slope":
      return { ...base, proc: "slope", lower: input.lower, upper: input.upper, pValue: input.pValue, alternative: input.alternative };
    case "correlation":
      return { ...base, proc: "correlation", r: input.r ?? Number.NaN };
  }
}
