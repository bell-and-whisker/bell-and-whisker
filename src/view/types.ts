import type { InferenceCard } from "../ui/InferencePanel";
import type { ProbProc } from "../ui/ProbabilityPanel";
import type { SurveyDefinition } from "../survey/survey";
import type { WhereSpec } from "../stats/where";

export type ResultKind =
  | "summary"
  | "frequency"
  | "histogram"
  | "boxplot"
  | "dotplot"
  | "bar"
  | "pie"
  | "scatter"
  | "regression"
  | "contingency"
  | "stem"
  | "timeseries"
  | "qq"
  | "sampling-dist"
  | "notice";

export interface ResultState {
  kind: ResultKind;
  title: string;
  column?: string;
  x?: string;
  y?: string;
  message?: string;
  replacedBy?: string;
  binStart?: number;
  binWidth?: number;
  group?: string;
  percent?: "count" | "row" | "col" | "total";
  stacked?: boolean;
  countColumns?: string[];
  otherRule?: "none" | "below" | "top";
  otherValue?: number;
  histScale?: "frequency" | "relative" | "density";
  markMean?: boolean;
  markMedian?: boolean;
  columns?: string[];
  where?: WhereSpec;
  countColumn?: string;
  pareto?: boolean;
  simP?: string;
  simN?: string;
  simRuns?: string;
  simSeed?: string;
  graphTitle?: string;
  graphX?: string;
  graphY?: string;
  predictX?: string;
}

export type SurveyTab = "build" | "take" | "merge";

/** Results-panel owner. Only one variant is live, so a switch drops the previous view's local state. */
export type ActiveView =
  | { kind: "empty"; notice: ResultState | null }
  | { kind: "analysis"; result: ResultState; inference: InferenceCard | null }
  | { kind: "probability"; proc: ProbProc; title: string }
  | { kind: "hub"; title: string }
  | { kind: "outlier"; title: string }
  | { kind: "survey"; title: string; tab: SurveyTab; hosted: SurveyDefinition | null };
