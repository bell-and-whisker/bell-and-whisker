import type { ReactNode } from "react";
import { ChartActionsContext } from "../charts/Charts";
import { decodeWhere, describeWhere, rowsMatching } from "../stats/where";
import type { InferenceCard, InferenceProc, InferenceRecipe } from "./InferencePanel";
import { ResultsErrorBoundary } from "./ResultsErrorBoundary";
import { ResultView } from "./ResultView";
import type { SimulatorRequest } from "./SimulatorDialog";
import { useViewState } from "../view/ViewState";
import { analysisResult, viewHeading } from "../view/view-state";
import type { ResultState } from "../view/types";

type ProbabilityModule = typeof import("./ProbabilityPanel");
type HubModule = typeof import("./SimulateHub");
type OutlierModule = typeof import("./OutlierSim");
type SurveyModule = typeof import("./SurveyPanel");
type InferenceModule = typeof import("./InferencePanel");

export function ResultsPane(props: {
  mobileTab: "data" | "analyze" | "results";
  tx: (text: string) => string;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  digits: number;
  onDigits: (digits: number) => void;
  canvasSurveyActive: boolean;
  lastSim: SimulatorRequest | null;
  onRunAgain: () => void;
  onCopyLink: () => void;
  onCopySteps: () => void;
  onOpenPicker: (opener: HTMLElement) => void;
  onShowResults: () => void;
  announce: (message: string) => void;
  probabilityUi: ProbabilityModule | null;
  hubUi: HubModule | null;
  outlierUi: OutlierModule | null;
  surveyUi: SurveyModule | null;
  inferenceUi: InferenceModule | null;
  onEditInference: (recipe: InferenceRecipe | null, proc: InferenceProc | null) => void;
  onAnalysisChange: (next: ResultState) => void;
}) {
  const { view, dispatch } = useViewState();
  const result = analysisResult(view);
  const inferenceCard: InferenceCard | null = view.kind === "analysis" ? view.inference : null;
  const surveyTab = view.kind === "survey" ? view.tab : "build";
  const hostedSurvey = view.kind === "survey" ? view.hosted : null;
  const tx = props.tx;

  return (
    <section className={`card pane-results${props.mobileTab !== "data" ? " show" : ""}`} aria-labelledby="results-h">
      <div className="card-head">
        <h2 id="results-h" tabIndex={-1}>{tx(viewHeading(view))}</h2>
      </div>
      <ResultsErrorBoundary resetKey={`${view.kind}:${view.kind === "probability" ? view.proc : ""}:${inferenceCard?.title ?? result?.title ?? ""}:${props.digits}`}>
        {view.kind === "empty" && !result && (
          <div className="quick-start-card">
            <h3>{tx("Ready to analyze")}</h3>
            <p>{tx("Load a course dataset or paste data into the grid, then pick a procedure from the top menu.")}</p>
            <div className="quick-start">
              <button type="button" className="secondary" onClick={(e) => props.onOpenPicker(e.currentTarget)}>{tx("Open a course dataset")}</button>
              <button type="button" className="secondary" onClick={() => {
                dispatch({ type: "show-probability", proc: "normal", title: "Normal Distribution" });
                props.onShowResults();
                props.announce("Normal Distribution calculator is open.");
              }}>{tx("Try Normal calculator")}</button>
              <button type="button" className="secondary" onClick={() => {
                dispatch({ type: "show-outlier" });
                props.onShowResults();
                props.announce("Outlier demo is open. Move the marked point and watch the mean, median, or fitted line.");
              }}>{tx("Explore Outlier demo")}</button>
            </div>
          </div>
        )}
        {view.kind === "probability" && props.probabilityUi && (
          <props.probabilityUi.ProbabilityPanel key={view.proc} proc={view.proc} digits={props.digits} onDigits={props.onDigits} />
        )}
        {view.kind === "hub" && props.hubUi && <props.hubUi.SimulateHub />}
        {view.kind === "outlier" && props.outlierUi && <props.outlierUi.OutlierSim />}
        {view.kind === "analysis" && inferenceCard && props.inferenceUi && (
          <>
            {inferenceCard.recipe?.where && decodeWhere(inferenceCard.recipe.where) && (
              <p className="meta-line">{tx("Where")}: {describeWhere(decodeWhere(inferenceCard.recipe.where)!)}. {rowsMatching(props.columns, props.rows, decodeWhere(inferenceCard.recipe.where)).length} {tx("rows used")}. {tx("The table itself stays the same.")}</p>
            )}
            <props.inferenceUi.InferenceResult
              card={inferenceCard}
              digits={props.digits}
              onDigits={props.onDigits}
              onEdit={() => props.onEditInference(inferenceCard.recipe ?? null, inferenceCard.recipe?.proc ?? null)}
            />
          </>
        )}
        {view.kind === "survey" && props.surveyUi && (
          <props.surveyUi.SurveyPanel initialTab={surveyTab} hosted={hostedSurvey} onAnnounce={props.announce} />
        )}
        {view.kind === "analysis" && !inferenceCard && result?.kind === "notice" && (
          <div className="note">
            <p>{result.message}</p>
            {result.replacedBy && (
              <p>
                <a href={`?dataset=${encodeURIComponent(result.replacedBy)}`}>{tx(`Open ${result.replacedBy}`)}</a>
              </p>
            )}
            {props.lastSim && (
              <button type="button" onClick={props.onRunAgain}>{tx("Run Again")}</button>
            )}
          </div>
        )}
        {view.kind === "analysis" && !inferenceCard && result && result.kind !== "notice" && (
          <>
            {result.where && <p className="meta-line">{tx("Where")}: {describeWhere(result.where)}. {rowsMatching(props.columns, props.rows, result.where).length} {tx("rows used")}. {tx("The table itself stays the same.")}</p>}
            <ChartActionsContext.Provider value={(
              <>
                <button type="button" className="secondary" onClick={props.onCopyLink}>{tx("Copy link to this analysis")}</button>
                <button type="button" className="secondary" onClick={props.onCopySteps}>{tx("Copy steps")}</button>
              </>
            ) as ReactNode}>
              <ResultView
                result={result}
                columns={props.columns}
                rows={rowsMatching(props.columns, props.rows, result.where)}
                numericColumns={props.numericColumns}
                digits={props.digits}
                protectSmallCells={props.canvasSurveyActive}
                onDigits={props.onDigits}
                onChange={props.onAnalysisChange}
              />
            </ChartActionsContext.Provider>
          </>
        )}
        {view.kind === "analysis" && (inferenceCard || (result && result.kind !== "notice" && !["histogram", "boxplot", "dotplot", "bar", "pie", "scatter", "regression", "qq", "timeseries"].includes(result.kind))) && (
          <div className="btnrow">
            <button type="button" className="secondary" onClick={props.onCopyLink}>{tx("Copy link to this analysis")}</button>
            <button type="button" className="secondary" onClick={props.onCopySteps}>{tx("Copy steps")}</button>
          </div>
        )}
      </ResultsErrorBoundary>
    </section>
  );
}
