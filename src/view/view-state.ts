import type { InferenceCard } from "../ui/InferencePanel";
import type { ProbProc } from "../ui/ProbabilityPanel";
import type { SurveyDefinition } from "../survey/survey";
import type { ActiveView, ResultState, SurveyTab } from "./types";

export const initialView: ActiveView = { kind: "empty", notice: null };

export type ViewAction =
  | { type: "show-empty"; notice?: ResultState | null }
  | { type: "show-analysis"; result: ResultState; inference?: InferenceCard | null }
  | { type: "patch-analysis"; result: ResultState }
  | { type: "show-probability"; proc: ProbProc; title: string }
  | { type: "show-hub" }
  | { type: "show-outlier" }
  | { type: "show-survey"; title: string; tab: SurveyTab; hosted: SurveyDefinition | null }
  | { type: "clear-replaced" };

export function viewReducer(state: ActiveView, action: ViewAction): ActiveView {
  switch (action.type) {
    case "show-empty":
      return { kind: "empty", notice: action.notice ?? null };
    case "show-analysis":
      return { kind: "analysis", result: action.result, inference: action.inference ?? null };
    case "patch-analysis":
      if (state.kind !== "analysis") return state;
      return { kind: "analysis", result: action.result, inference: state.inference };
    case "show-probability":
      return { kind: "probability", proc: action.proc, title: action.title };
    case "show-hub":
      return { kind: "hub", title: "Simulations Hub" };
    case "show-outlier":
      return { kind: "outlier", title: "Outlier Demo" };
    case "show-survey":
      return { kind: "survey", title: action.title, tab: action.tab, hosted: action.hosted };
    case "clear-replaced":
      if (state.kind === "empty" && state.notice?.replacedBy) return { kind: "empty", notice: null };
      return state;
  }
}

export function viewHeading(view: ActiveView): string {
  switch (view.kind) {
    case "empty":
      return view.notice?.title ?? "Analysis";
    case "analysis":
      return view.inference?.title ?? view.result.title;
    case "probability":
    case "hub":
    case "outlier":
    case "survey":
      return view.title;
  }
}

export function viewLead(view: ActiveView): string {
  switch (view.kind) {
    case "analysis":
      if (view.inference) return `${view.inference.title} results`;
      if (view.result.kind !== "notice") return `${view.result.title} results`;
      return view.result.title;
    case "probability":
      return `${view.title} results`;
    case "survey":
      return "Survey";
    case "hub":
      return "Simulations Hub";
    case "empty":
      return view.notice?.kind === "notice" && view.notice.title ? view.notice.title : "";
    case "outlier":
      return view.title;
  }
}

export function analysisResult(view: ActiveView): ResultState | null {
  if (view.kind === "analysis") return view.result;
  if (view.kind === "empty") return view.notice;
  if (view.kind === "probability" || view.kind === "hub" || view.kind === "outlier" || view.kind === "survey") {
    return { kind: "notice", title: view.title, message: view.title };
  }
  return null;
}
