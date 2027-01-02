import { useEffect, useState } from "react";
import {
  BarChart,
  BoxplotChart,
  DotplotChart,
  HistogramChart,
  PieChart,
  ScatterChart,
} from "../charts/Charts";
import { GroupedBarChart, GroupedBoxplotChart, QQChart, TimeSeriesChart } from "../charts/MoreCharts";
import {
  boxplotStats,
  collectNumeric,
  collectPairs,
  contingencyFromSummary,
  contingencyTable,
  formatDisplay,
  formatInteger,
  formatNumber,
  formatPValue,
  formatPercent,
  frequencyTable,
  groupFrequencyOther,
  groupedFrequencyTable,
  countsFromSummary,
  simulateSampleProportions,
  histogramBins,
  ignoredTextNote,
  locatorPercentile,
  sortedCopy,
  niceHistogramDefaults,
  linearFit,
  meanResponseInterval,
  predict,
  predictionInterval,
  residuals,
  slopeInterval,
  summaryMeasures,
  type LinearFit,
} from "../stats";
import { groupedSummary, groupedValues, normalQQ, stemAndLeaf, twoWayCounts } from "../stats/describe-extra";
import { DisplayDigits } from "./DisplayDigits";
import { Phrase } from "../i18n/Phrase";
import { t } from "../i18n/runtime";
import { interpretResult } from "../results/templates";
import type { ResultState } from "../view/types";

const GRAPH_LABELS_KEY = "bw-graph-labels-open";

function GraphLabelFields(props: { result: ResultState; onChange: (result: ResultState) => void }) {
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(GRAPH_LABELS_KEY) === "1"; } catch { return false; }
  });
  return (
    <details
      className="fold"
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        setOpen(next);
        try { localStorage.setItem(GRAPH_LABELS_KEY, next ? "1" : "0"); } catch { /* private mode */ }
      }}
    >
      <summary>{t("Graph labels")}</summary>
      <div className="graph-label-row">
        <div className="field">
          <label htmlFor="graph-title">{t("Graph title")}</label>
          <input id="graph-title" value={props.result.graphTitle ?? ""} onChange={(e) => props.onChange({ ...props.result, graphTitle: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="graph-x">{t("Horizontal axis label")}</label>
          <input id="graph-x" value={props.result.graphX ?? ""} onChange={(e) => props.onChange({ ...props.result, graphX: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="graph-y">{t("Vertical axis label")}</label>
          <input id="graph-y" value={props.result.graphY ?? ""} onChange={(e) => props.onChange({ ...props.result, graphY: e.target.value })} />
        </div>
      </div>
    </details>
  );
}

export function ResultView(props: {
  result: ResultState;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  digits: number;
  protectSmallCells?: boolean;
  onDigits: (digits: number) => void;
  onChange: (r: ResultState) => void;
}) {
  const { result, columns, rows, digits } = props;
  const show = (value: number) => formatDisplay(value, digits);
  const [regressionAlpha, setRegressionAlpha] = useState("0.05");
  const graphLabels = { title: result.graphTitle, x: result.graphX, y: result.graphY };
  const labelEditor = <GraphLabelFields result={result} onChange={props.onChange} />;
  const cells = (name?: string) => {
    const i = columns.indexOf(name ?? "");
    return i < 0 ? [] : rows.map((r) => r[i] ?? "");
  };

  if (result.kind === "summary" && result.column && result.group) {
    const grouped = groupedSummary(cells(result.column), cells(result.group));
    return (
      <OutputTable
        fit
        caption={`Summary measures for ${result.column} by ${result.group}`}
        columns={["Group", "n", "Mean", "SD", "Median", "Q1", "Q3"]}
        rows={grouped.groups.map((g) => [g.group, formatInteger(g.summary.n), show(g.summary.mean), show(g.summary.sd), show(g.summary.median), show(g.summary.q1), show(g.summary.q3)])}
        note={`Missing or incomplete rows = ${grouped.missing}. Method: sample SD uses n − 1. Quartiles use the textbook locator method.`}
      />
    );
  }

  if (result.kind === "summary" && result.columns && result.columns.length > 1) {
    const headers = ["Column", "n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"];
    const body = result.columns.map((name) => {
      const s = summaryMeasures(collectNumeric(cells(name)));
      return [name, formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv];
    });
    return (
      <>
        <DisplayDigits digits={digits} onDigits={props.onDigits} />
        <p className="meta-line"><Phrase text="Method: sample SD uses n − 1. Quartiles use the textbook locator method, L = (k/100)n. CV is the SD divided by the absolute mean, times 100." /></p>
        <OutputTable fit caption="Summary measures for selected columns" columns={headers} rows={body.map((row) => row.map((v) => typeof v === "number" ? show(v) : v))} />
      </>
    );
  }

  if (result.kind === "summary" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const s = summaryMeasures(sample);
    return (
      <>
        <DisplayDigits digits={digits} onDigits={props.onDigits} />
        <p className="meta-line">n = {s.n} · missing = {s.missing} · Method: sample SD uses n − 1. Quartiles use the textbook locator method, L = (k/100)n.</p>
        {ignoredTextNote(sample) && <p className="note" role="status">{ignoredTextNote(sample)}</p>}
        {s.n === 0 && <p className="alert" role="alert"><Phrase text={`No numeric values were found in ${result.column}. Blank cells, NA, and non-numeric text are skipped. Enter numbers, then compute again.`} /></p>}
        {s.n === 1 && <p className="note"><Phrase text="Only 1 numeric value is present. The mean, median, and quartiles equal that value. SD, SE, and variance need at least 2 values, so those cells show an em dash." /></p>}
        {s.n >= 2 && s.sd === 0 && <p className="note"><Phrase text="Every numeric value is the same, so the SD and variance are 0." /></p>}
        <div className="tablewrap summary-fit" tabIndex={0} role="region" aria-label={t("Summary measures")}>
          <table>
            <caption>{t(`Summary measures for ${result.column}`)}</caption>
            <thead>
              <tr>
                {["n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"].map((h) => <th key={h} scope="col">{t(h)}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                {[formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v, i) => (
                  <td key={i}>{typeof v === "number" ? show(v) : t(String(v))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="btnrow">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const headers = ["n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"];
              const cells = [formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v) => (typeof v === "number" ? show(v) : String(v)));
              void navigator.clipboard.writeText([headers.join(","), cells.join(",")].join("\n"));
            }}
          >
            {t("Copy table as CSV")}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const cells = [formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v) => (typeof v === "number" ? show(v) : String(v)).replace(/,/g, ""));
              void navigator.clipboard.writeText(cells.join("\t"));
            }}
          >
            {t("Copy plain numbers")}
          </button>
        </div>
        {sample.n > 0 && <PercentileBox column={result.column} values={sample.values} />}
        {sample.n > 0 && (
          <HistogramPanel
            column={result.column}
            values={sample.values}
            start={result.binStart}
            width={result.binWidth}
            scale={result.histScale}
            onChange={(binStart, binWidth) => props.onChange({ ...result, binStart, binWidth })}
            onScale={(histScale) => props.onChange({ ...result, histScale })}
            markMean={result.markMean}
            markMedian={result.markMedian}
            onMarks={(markMean, markMedian) => props.onChange({ ...result, markMean, markMedian })}
          />
        )}
        <Gaise text="Describe the shape, center, and spread. Note outliers and whether the sample is a random sample from the population of interest." />
      </>
    );
  }

  if (result.kind === "sampling-dist") {
    return <SamplingDistPanel result={result} digits={digits} onChange={props.onChange} />;
  }
  if (result.kind === "frequency" && result.column) {
    const base = result.binWidth && result.binWidth > 0
      ? groupedFrequencyTable(cells(result.column), result.binStart ?? 0, result.binWidth)
      : frequencyTable(cells(result.column));
    const rule = result.otherRule ?? "none";
    const amount = result.otherValue ?? (rule === "top" ? 5 : 2);
    const f = groupFrequencyOther(base, rule === "below" ? { kind: "below", threshold: amount } : rule === "top" ? { kind: "top", count: amount } : { kind: "none" });
    return (
      <>
        <div className="field">
          <label htmlFor="other-rule">{t("Other bucket")}</label>
          <select
            id="other-rule"
            value={rule}
            onChange={(e) => props.onChange({ ...result, otherRule: e.target.value as ResultState["otherRule"] })}
          >
            <option value="none"><Phrase text="No Other bucket" /></option>
            <option value="below"><Phrase text="Group categories below a frequency" /></option>
            <option value="top"><Phrase text="Keep the top categories" /></option>
          </select>
        </div>
        {rule !== "none" && (
          <div className="field">
            <label htmlFor="other-value">{t(rule === "top" ? "Number of categories to keep" : "Frequency threshold")}</label>
            <input
              id="other-value"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => props.onChange({ ...result, otherValue: Number(e.target.value) })}
            />
          </div>
        )}
        <OutputTable
          caption={`Frequency table for ${result.column}`}
          columns={["Value", "Frequency", "Relative frequency", "Percent", "Cumulative frequency", "Cumulative relative frequency"]}
          rows={f.rows.map((r) => [r.value, formatInteger(r.frequency), formatDisplay(r.relative, 4), formatPercent(r.relative, 1), formatInteger(r.cumulative), formatDisplay(r.cumulativeRelative, 4)])}
          note={`n = ${f.n}, missing = ${f.missing}.${f.grouped ? ` Other combines ${f.grouped} categories.` : ""}`}
        />
      </>
    );
  }

  if (result.kind === "histogram" && result.column) {
    const sample = collectNumeric(cells(result.column));
    return (
      <>
        <HistogramPanel
          column={result.column}
          values={sample.values}
          start={result.binStart}
          width={result.binWidth}
          scale={result.histScale}
          labels={graphLabels}
          onChange={(binStart, binWidth) => props.onChange({ ...result, binStart, binWidth })}
          onScale={(histScale) => props.onChange({ ...result, histScale })}
          markMean={result.markMean}
          markMedian={result.markMedian}
          onMarks={(markMean, markMedian) => props.onChange({ ...result, markMean, markMedian })}
        />
        {labelEditor}
      </>
    );
  }
  if (result.kind === "boxplot" && result.column && result.group) {
    return <><GroupedBoxplotChart column={result.column} groups={groupedValues(cells(result.column), cells(result.group))} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "boxplot" && result.column) {
    return <><BoxplotChart column={result.column} stats={boxplotStats(collectNumeric(cells(result.column)))} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "stem" && result.column) {
    const stem = stemAndLeaf(collectNumeric(cells(result.column)).values);
    return (
      <>
        <p className="meta-line">{stem.note}</p>
        <p className="note"><Phrase text={`Stem-and-leaf of ${collectNumeric(cells(result.column)).n} values of ${result.column}. ${stem.rows.length} stems. ${stem.note}`} /></p>
        <OutputTable caption={`Stem-and-leaf for ${result.column}`} columns={["Stem", "Leaves", "Count"]} rows={stem.rows.map((r) => [r.stem, r.leaves, r.count])} />
      </>
    );
  }
  if (result.kind === "qq" && result.column) {
    return <><QQChart column={result.column} points={normalQQ(collectNumeric(cells(result.column)).values)} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "timeseries" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const xs = result.group
      ? collectNumeric(cells(result.group)).values
      : sample.values.map((_, i) => i + 1);
    const n = Math.min(sample.values.length, xs.length);
    return <><TimeSeriesChart column={result.column} values={sample.values.slice(0, n)} xs={xs.slice(0, n)} xLabel={result.group ?? "Index"} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "dotplot" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const stats = summaryMeasures(sample);
    return (
      <>
        <MarkerChecks result={result} onChange={props.onChange} />
        <DotplotChart column={result.column} values={sample.values} stats={{ mean: stats.mean, median: stats.median, sd: stats.sd }} markMean={result.markMean} markMedian={result.markMedian} labels={graphLabels} />
        {labelEditor}
      </>
    );
  }
  if (result.kind === "bar" && result.x && result.y) {
    const table = twoWayCounts(cells(result.x), cells(result.y));
    return <><GroupedBarChart rowName={result.x} colName={result.y} rowLabels={table.rowLabels} colLabels={table.colLabels} counts={table.counts} stacked={!!result.stacked} labels={graphLabels} />{labelEditor}</>;
  }
  if ((result.kind === "bar" || result.kind === "pie") && result.column) {
    const summary = result.countColumn
      ? countsFromSummary(cells(result.column), cells(result.countColumn), !!result.pareto)
      : null;
    const f = summary ? null : frequencyTable(cells(result.column));
    let labels = summary ? summary.labels : f!.rows.map((r) => r.value);
    let counts = summary ? summary.counts : f!.rows.map((r) => r.frequency);
    if (!summary && result.pareto) {
      const order = labels.map((label, i) => ({ label, count: counts[i] ?? 0 })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
      labels = order.map((item) => item.label);
      counts = order.map((item) => item.count);
    }
    return result.kind === "bar"
      ? <><BarChart column={result.column} labels={labels} counts={counts} graphLabels={graphLabels} />{labelEditor}</>
      : <><PieChart column={result.column} labels={labels} counts={counts} graphLabels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "scatter" && result.x && result.y && result.group) {
    const groupCells = cells(result.group);
    const xs = cells(result.x);
    const ys = cells(result.y);
    const points: Array<{ x: number; y: number; group: string }> = [];
    for (let i = 0; i < Math.min(xs.length, ys.length, groupCells.length); i++) {
      const x = Number(xs[i]);
      const y = Number(ys[i]);
      const group = groupCells[i]?.trim() ?? "";
      if (!group || !Number.isFinite(x) || !Number.isFinite(y)) continue;
      points.push({ x, y, group });
    }
    return (
      <>
        <ScatterChart
          xName={result.x}
          yName={result.y}
          x={points.map((point) => point.x)}
          y={points.map((point) => point.y)}
          groups={points.map((point) => point.group)}
          groupName={result.group}
          labels={graphLabels}
        />
        {labelEditor}
      </>
    );
  }
  if ((result.kind === "scatter" || result.kind === "regression") && result.x && result.y) {
    const labels = [""];
    return (
      <>
        {labels.map((label) => {
          const pairs = collectPairs(cells(result.x!), cells(result.y!));
          const fit = result.kind === "regression" ? linearFit(pairs) : null;
          const suffix = "";
          return (
            <section key={label || "all"}>
              <ScatterChart xName={result.x!} yName={result.y!} x={pairs.x} y={pairs.y} fit={fit} labels={graphLabels} />
              {fit && Number.isFinite(fit.slope) && (
                <ScatterChart
                  xName={result.x!}
                  yName="Residual"
                  x={pairs.x}
                  y={residuals(pairs, fit)}
                  baseline={0}
                  titleOverride={`Residual plot of ${result.y} versus ${result.x}${suffix}`}
                />
              )}
              {fit && !Number.isFinite(fit.slope) && (
                <p className="alert" role="alert">
                  {fit.n < 3
                    ? "A linear fit with inference needs at least 3 complete pairs. Add more rows, then compute again."
                    : "The X values are all the same, so a slope cannot be estimated. Choose an X variable that varies."}
                </p>
              )}
              {fit && Number.isFinite(fit.slope) && fit.n >= 3 && (
                <>
                  <DisplayDigits digits={digits} onDigits={props.onDigits} />
                  <OutputTable
                    caption={`Correlation and linear fit${suffix}`}
                    columns={["Parameter", "Estimate", "SE", "t", "P-value"]}
                    rows={[
                      ["r", show(fit.r), "—", "—", "—"],
                      ["R-squared", show(fit.rSquared), "—", "—", "—"],
                      ["Slope", show(fit.slope), show(fit.slopeSe), fit.se === 0 ? "—" : show(fit.slopeT), fit.se === 0 ? "—" : formatPValue(fit.slopeP, digits)],
                      ["Intercept", show(fit.intercept), show(fit.interceptSe), fit.se === 0 ? "—" : show(fit.interceptT), fit.se === 0 ? "—" : formatPValue(fit.interceptP, digits)],
                    ]}
                    note={`Method: least-squares linear fit. ŷ = ${show(fit.intercept)} + ${show(fit.slope)} x · n = ${fit.n} complete pairs · missing = ${fit.missing}`}
                  />
                  {fit.se === 0 && <p className="note" role="status">{t("Perfect linear fit: residual SE = 0, so t is infinite or undefined.")}</p>}
                  {result.kind === "regression" && Number.isFinite(fit.se) && (
                    <PredictionBox fit={fit} value={result.predictX ?? ""} digits={digits} onChange={(predictX) => props.onChange({ ...result, predictX })} />
                  )}
                  {Number.isFinite(fit.se) && (
                    <OutputTable
                      caption={`Regression intervals at the mean of X${suffix}`}
                      columns={["Interval", "Estimate", "Lower", "Upper"]}
                      rows={[
                        ["95% CI for slope", show(fit.slope), show(slopeInterval(fit).lower), show(slopeInterval(fit).upper)],
                        ["95% CI for mean response", show(meanResponseInterval(fit, fit.xMean).fit), show(meanResponseInterval(fit, fit.xMean).lower), show(meanResponseInterval(fit, fit.xMean).upper)],
                        ["95% prediction interval", show(predictionInterval(fit, fit.xMean).fit), show(predictionInterval(fit, fit.xMean).lower), show(predictionInterval(fit, fit.xMean).upper)],
                      ]}
                    />
                  )}
                  <div className="field">
                    <label htmlFor="reg-alpha">{t("Significance level α")}</label>
                    <input id="reg-alpha" value={regressionAlpha} onChange={(e) => setRegressionAlpha(e.target.value)} />
                  </div>
                  <div className="note">
                    <h3>{t("Interpretation")}</h3>
                    {interpretResult({
                      proc: "slope",
                      variable: result.x!,
                      variable2: result.y!,
                      level: 0.95,
                      alpha: Number(regressionAlpha) > 0 && Number(regressionAlpha) < 1 ? Number(regressionAlpha) : 0.05,
                      pValue: fit.slopeP,
                      lower: slopeInterval(fit).lower,
                      upper: slopeInterval(fit).upper,
                      alternative: "two",
                      digits: 4,
                      language: document.documentElement.lang === "es" ? "es" : "en",
                    }).map((line) => <p key={line}>{line}</p>)}
                    {interpretResult({
                      proc: "correlation",
                      variable: result.x!,
                      variable2: result.y!,
                      level: 0.95,
                      alpha: 0.05,
                      r: fit.r,
                      digits: 4,
                      language: document.documentElement.lang === "es" ? "es" : "en",
                    }).map((line) => <p key={line}>{line}</p>)}
                  </div>
                  <Gaise text="Check linearity and constant spread. Correlation does not by itself establish causation. Note high-leverage points." />
                </>
              )}
            </section>
          );
        })}
        {labelEditor}
      </>
    );
  }
  if (result.kind === "contingency" && result.x && (result.y || (result.countColumns && result.countColumns.length >= 2))) {
    const table = result.countColumns && result.countColumns.length >= 2
      ? contingencyFromSummary(cells(result.x), result.countColumns, result.countColumns.map((name) => cells(name)))
      : contingencyTable(cells(result.x), cells(result.y));
    if (props.protectSmallCells && table.counts.some((row) => row.some((count) => count > 0 && count < 5))) {
      return (
        <p className="alert" role="alert">
          <Phrase text="This class dataset has a crosstab cell with fewer than 5 responses. Merge or suppress small categories before showing the table." />
        </p>
      );
    }
    const mode = result.percent ?? "count";
    const cell = (i: number, j: number) => {
      const count = table.counts[i][j];
      if (mode === "row") return table.rowTotals[i] ? formatPercent(count / table.rowTotals[i], 1) : "—";
      if (mode === "col") return table.colTotals[j] ? formatPercent(count / table.colTotals[j], 1) : "—";
      if (mode === "total") return table.total ? formatPercent(count / table.total, 1) : "—";
      return count;
    };
    return (
      <>
        <div className="field">
          <label htmlFor="pct-mode">{t("Show")}</label>
          <select id="pct-mode" value={mode} onChange={(e) => props.onChange({ ...result, percent: e.target.value as ResultState["percent"] })}>
            <option value="count"><Phrase text="Counts" /></option>
            <option value="row"><Phrase text="Row percents" /></option>
            <option value="col"><Phrase text="Column percents" /></option>
            <option value="total"><Phrase text="Total percents" /></option>
          </select>
        </div>
        <OutputTable
          caption={result.countColumns ? `Contingency table: ${result.x} by counts` : `Contingency table: ${result.x} by ${result.y}`}
          columns={[result.x, ...table.colLabels, "Total"]}
          rows={[
            ...table.rowLabels.map((lab, i) => [lab, ...table.colLabels.map((_, j) => cell(i, j)), mode === "count" ? table.rowTotals[i] : ""]),
            ["Total", ...table.colTotals, table.total],
          ]}
          note={`n = ${table.total}, missing pairs = ${table.missing}. Expected counts and chi-square contributions are available from Inference > Chi-Square Independence.`}
        />
      </>
    );
  }
  return <p><Phrase text="Choose a column to continue." /></p>;
}

function PercentileBox(props: { column: string; values: number[] }) {
  const [draft, setDraft] = useState("80");
  const [message, setMessage] = useState<string | null>(null);
  return (
    <form
      className="bin-controls percentile-box"
      onSubmit={(e) => {
        e.preventDefault();
        const p = Number(draft);
        if (!Number.isFinite(p) || p < 0 || p > 100) {
          setMessage("Enter a percentile from 0 to 100.");
          return;
        }
        const value = locatorPercentile(sortedCopy(props.values), p / 100);
        setMessage(`The ${formatNumber(p, 4)} percentile of ${props.column} is ${formatNumber(value, 6)}.`);
      }}
    >
      <div className="field">
        <label htmlFor="percentile-p">{t("Percentile from 0 to 100")}</label>
        <input id="percentile-p" type="number" min="0" max="100" step="any" value={draft} onChange={(e) => setDraft(e.target.value)} />
      </div>
      <button type="submit"><Phrase text="Show percentile" /></button>
      {message && <p className="note" role="status">{message}</p>}
    </form>
  );
}

function PredictionBox(props: { fit: LinearFit; value: string; digits: number; onChange: (value: string) => void }) {
  const x = Number(props.value);
  const ready = props.value.trim() !== "" && Number.isFinite(x);
  const show = (value: number) => formatDisplay(value, props.digits);
  const mean = ready ? meanResponseInterval(props.fit, x) : null;
  const pred = ready ? predictionInterval(props.fit, x) : null;
  return (
    <div className="field">
      <label htmlFor="predict-x">{t("Predict Y at X")}</label>
      <input id="predict-x" className="compact-input" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      {ready && mean && pred && (
        <OutputTable
          caption={`Prediction at X = ${props.value}`}
          columns={["Quantity", "Estimate", "Lower", "Upper"]}
          rows={[
            ["Predicted Y", show(predict(props.fit, x)), "—", "—"],
            ["95% CI for mean response", show(mean.fit), show(mean.lower), show(mean.upper)],
            ["95% prediction interval", show(pred.fit), show(pred.lower), show(pred.upper)],
          ]}
        />
      )}
      {props.value.trim() !== "" && !Number.isFinite(x) && <p className="alert" role="alert">{t("Enter a numeric X value.")}</p>}
    </div>
  );
}

function SamplingDistPanel(props: { result: ResultState; digits: number; onChange: (result: ResultState) => void }) {
  const [p, setP] = useState(props.result.simP ?? "0.5");
  const [n, setN] = useState(props.result.simN ?? "30");
  const [runs, setRuns] = useState(props.result.simRuns ?? "1000");
  const [seed, setSeed] = useState(props.result.simSeed ?? "1");
  const [error, setError] = useState<string | null>(null);
  const [sim, setSim] = useState<ReturnType<typeof simulateSampleProportions> | null>(null);
  const show = (value: number) => formatDisplay(value, props.digits);
  return (
    <>
      <div className="field">
        <label htmlFor="sd-p">{t("Success probability")}</label>
        <input id="sd-p" value={p} onChange={(e) => setP(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-n">{t("Sample size")}</label>
        <input id="sd-n" value={n} onChange={(e) => setN(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-runs">{t("Number of samples")}</label>
        <input id="sd-runs" value={runs} onChange={(e) => setRuns(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-seed">{t("Seed")}</label>
        <input id="sd-seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
      </div>
      <button type="button" onClick={() => {
        try {
          const next = simulateSampleProportions(Number(p), Number(n), Number(runs), Number(seed));
          setSim(next);
          setError(null);
          props.onChange({ ...props.result, simP: p, simN: n, simRuns: runs, simSeed: seed });
        } catch (err) {
          setError(err instanceof Error ? err.message : "The sampling distribution could not be simulated.");
        }
      }}>{t("Compute")}</button>
      {error && <p className="alert" role="alert">{error}</p>}
      {sim && (
        <>
          <OutputTable
            caption="Sample proportions"
            columns={["Quantity", "Value"]}
            rows={[
              ["Samples", sim.runs],
              ["Sample size", sim.n],
              ["Mean of sample proportions", show(sim.mean)],
              ["SD of sample proportions", show(sim.sd)],
              ["Population proportion", show(sim.theoreticalMean)],
              ["Theoretical SD", show(sim.theoreticalSd)],
            ]}
            note={`Binary population with p = ${sim.p}. Seed ${sim.seed}.`}
          />
          <HistogramChart column="Sample proportion" bins={histogramBins(sim.proportions)} n={sim.proportions.length} />
        </>
      )}
    </>
  );
}

function HistogramPanel(props: {
  column: string;
  values: number[];
  start?: number;
  width?: number;
  scale?: "frequency" | "relative" | "density";
  onChange: (start: number, width: number) => void;
  onScale: (scale: "frequency" | "relative" | "density") => void;
  markMean?: boolean;
  markMedian?: boolean;
  onMarks: (markMean: boolean, markMedian: boolean) => void;
  labels?: { title?: string; x?: string; y?: string };
}) {
  const defaults = niceHistogramDefaults(props.values);
  const start = props.start ?? defaults.start;
  const width = props.width ?? defaults.width;
  const scale = props.scale ?? "frequency";
  const [startDraft, setStartDraft] = useState(String(start));
  const [widthDraft, setWidthDraft] = useState(String(width));
  useEffect(() => {
    setStartDraft(String(start));
    setWidthDraft(String(width));
  }, [props.column, start, width]);
  const bins = histogramBins(props.values, start, width);
  return (
    <>
      <form
        className="bin-controls hist-strip"
        onSubmit={(e) => {
          e.preventDefault();
          const nextStart = Number(startDraft);
          const nextWidth = Number(widthDraft);
          if (Number.isFinite(nextStart) && nextWidth > 0) props.onChange(nextStart, nextWidth);
        }}
      >
        <div className="field">
          <label htmlFor="hist-scale">{t("Histogram scale")}</label>
          <select id="hist-scale" value={scale} onChange={(e) => props.onScale(e.target.value as "frequency" | "relative" | "density")}>
            <option value="frequency">{t("Frequency")}</option>
            <option value="relative">{t("Relative frequency")}</option>
            <option value="density">{t("Density")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="bin-start">{t("Bin start")}</label>
          <input id="bin-start" className="compact-input" type="number" step="any" value={startDraft} onChange={(e) => setStartDraft(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="bin-width">{t("Bin width")}</label>
          <input id="bin-width" className="compact-input" type="number" step="any" min="0" value={widthDraft} onChange={(e) => setWidthDraft(e.target.value)} />
        </div>
        <button type="submit"><Phrase text="Update bins" /></button>
        <MarkerChecks
          result={{ kind: "histogram", title: "Histogram", markMean: props.markMean, markMedian: props.markMedian }}
          onChange={(next) => props.onMarks(!!next.markMean, !!next.markMedian)}
        />
      </form>
      <HistogramChart
        key={`${props.column}-${props.values.length}-${start}-${width}`}
        column={props.column}
        bins={bins}
        n={props.values.length}
        values={props.values}
        scale={scale}
        stats={(() => {
          const summary = summaryMeasures(collectNumeric(props.values.map(String)));
          return { mean: summary.mean, median: summary.median, sd: summary.sd };
        })()}
        markMean={props.markMean}
        markMedian={props.markMedian}
        labels={props.labels}
      />
    </>
  );
}

function MarkerChecks(props: { result: ResultState; onChange: (result: ResultState) => void }) {
  return (
    <div className="marker-checks">
      <label className="check">
        <input type="checkbox" checked={!!props.result.markMean} onChange={(e) => props.onChange({ ...props.result, markMean: e.target.checked })} />
        {t("Mark mean")}
      </label>
      <label className="check">
        <input type="checkbox" checked={!!props.result.markMedian} onChange={(e) => props.onChange({ ...props.result, markMedian: e.target.checked })} />
        {t("Mark median")}
      </label>
    </div>
  );
}

function modeText(mode: number[] | "none" | "multiple"): string {
  if (mode === "none" || mode === "multiple") return mode;
  return mode.map(String).join(", ");
}

function OutputTable(props: { caption: string; columns: string[]; rows: Array<Array<string | number>>; note?: string; fit?: boolean }) {
  return (
    <>
      {props.note && <p className="meta-line">{props.note}</p>}
      <div className={props.fit ? "tablewrap summary-fit" : "tablewrap"} tabIndex={0} role="region" aria-label={props.caption}>
        <table>
          <caption>{props.caption}</caption>
          <thead>
            <tr>{props.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
          </thead>
          <tbody>
            {props.rows.map((r, i) => (
              <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const text = [props.columns.join(","), ...props.rows.map((r) => r.join(","))].join("\n");
          void navigator.clipboard.writeText(text);
        }}
      >
        Copy table as CSV
      </button>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const plain = (cell: string | number) => String(cell).replace(/,/g, "");
          const text = props.rows.map((r) => r.map(plain).join("\t")).join("\n");
          void navigator.clipboard.writeText(text);
        }}
      >
        Copy plain numbers
      </button>
    </>
  );
}

function Gaise({ text }: { text: string }) {
  return (
    <div className="gaise-box">
      <strong><Phrase text="Conditions & Scope (GAISE):" /></strong> <Phrase text={text} />
    </div>
  );
}
