import type { Alternative } from "../stats/inference";

export type InterpretKind =
  | "one-prop"
  | "two-prop"
  | "one-mean"
  | "two-means"
  | "paired"
  | "gof"
  | "independence"
  | "anova"
  | "slope"
  | "correlation";

interface InterpretationBase {
  variable: string;
  variable2?: string;
  success?: string;
  level: number;
  alpha: number;
  digits?: number;
  language?: "en" | "es";
}

export interface OnePropResult extends InterpretationBase {
  proc: "one-prop";
  lower?: number;
  upper?: number;
  pValue?: number;
  nullValue?: number;
  alternative?: Alternative;
}

export interface TwoPropResult extends InterpretationBase {
  proc: "two-prop";
  lower?: number;
  upper?: number;
  pValue?: number;
  alternative?: Alternative;
}

export interface OneMeanResult extends InterpretationBase {
  proc: "one-mean";
  lower?: number;
  upper?: number;
  pValue?: number;
  nullValue?: number;
  alternative?: Alternative;
}

export interface TwoMeansResult extends InterpretationBase {
  proc: "two-means";
  lower?: number;
  upper?: number;
  pValue?: number;
  alternative?: Alternative;
}

export interface PairedResult extends InterpretationBase {
  proc: "paired";
  lower?: number;
  upper?: number;
  pValue?: number;
  nullValue?: number;
  alternative?: Alternative;
}

export interface GofResult extends InterpretationBase {
  proc: "gof";
  pValue?: number;
}

export interface IndependenceResult extends InterpretationBase {
  proc: "independence";
  pValue?: number;
}

export interface AnovaResult extends InterpretationBase {
  proc: "anova";
  pValue?: number;
}

export interface SlopeResult extends InterpretationBase {
  proc: "slope";
  lower?: number;
  upper?: number;
  pValue?: number;
  alternative?: Alternative;
}

export interface CorrelationResult extends InterpretationBase {
  proc: "correlation";
  r: number;
}

export type ProcedureResult =
  | OnePropResult
  | TwoPropResult
  | OneMeanResult
  | TwoMeansResult
  | PairedResult
  | GofResult
  | IndependenceResult
  | AnovaResult
  | SlopeResult
  | CorrelationResult;
