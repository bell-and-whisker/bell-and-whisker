import { useEffect, useState } from "react";
import { ModalDialog } from "./ModalDialog";
import { t } from "../i18n/runtime";
import type { MenuItem } from "./menus";
import { emptyWhere, WhereFields, whereFromDraft, type WhereDraft } from "./WhereFields";
import type { ResultKind, ResultState } from "../view/types";
import { collectNumeric, niceHistogramDefaults } from "../stats/descriptive";

export function ProcedureDialog(props: {
  item: MenuItem;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onCompute: (result: ResultState) => void;
}) {
  const proc = props.item.proc ?? "";
  const choices = proc === "frequency" || proc === "bar" || proc === "pie" || proc === "contingency" ? props.columns : props.numericColumns;
  const [column, setColumn] = useState(choices[0] ?? props.columns[0] ?? "");
  const [x, setX] = useState(choices[0] ?? "");
  const [y, setY] = useState(choices[1] ?? choices[0] ?? "");
  const [group, setGroup] = useState("");
  const [stacked, setStacked] = useState(false);
  const [whereDraft, setWhereDraft] = useState<WhereDraft>(emptyWhere);
  const [summaryTable, setSummaryTable] = useState(false);
  const [countColumns, setCountColumns] = useState(props.numericColumns.slice(0, 2));
  const [summaryColumns, setSummaryColumns] = useState<string[]>([]);
  const [binNumeric, setBinNumeric] = useState(false);
  const [binStart, setBinStart] = useState("0");
  const [binWidth, setBinWidth] = useState("1");
  const [chartSummary, setChartSummary] = useState(false);
  const needsTwo = proc === "scatter" || proc === "regression" || proc === "contingency" || proc === "bar" || (proc === "pie" && chartSummary);
  const [pareto, setPareto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setCountColumns((current) => current.length >= 2 ? current : props.numericColumns.slice(0, 2));
  }, [props.numericColumns]);

  return (
    <ModalDialog labelledBy="proc-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="proc-h">{t(props.item.label)}</h2>
      {(proc === "bar" || proc === "pie") && (
        <fieldset className="survey-q">
          <legend>{t("Input")}</legend>
          <label className="check"><input type="radio" name="chart-mode" checked={!chartSummary} onChange={() => setChartSummary(false)} /> {t("With data")}</label>
          <label className="check"><input type="radio" name="chart-mode" checked={chartSummary} onChange={() => setChartSummary(true)} /> {t("With summary")}</label>
        </fieldset>
      )}
      {proc === "contingency" && (
        <fieldset className="survey-q">
          <legend>{t("Input")}</legend>
          <label className="check"><input type="radio" name="cont-mode" checked={!summaryTable} onChange={() => setSummaryTable(false)} /> {t("With data")}</label>
          <label className="check"><input type="radio" name="cont-mode" checked={summaryTable} onChange={() => setSummaryTable(true)} /> {t("With summary")}</label>
        </fieldset>
      )}
      {proc === "contingency" && summaryTable ? (
        <>
          <div className="field">
            <label htmlFor="x-col">{t("Row label column")}</label>
            <select id="x-col" value={x} onChange={(e) => setX(e.target.value)}>
              {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          <fieldset className="sample-cols">
            <legend>{t("Count columns")}</legend>
            {props.numericColumns.map((c) => (
              <label key={c} className="check">
                <input
                  type="checkbox"
                  checked={countColumns.includes(c)}
                  onChange={(e) => setCountColumns((current) => e.target.checked ? [...current, c] : current.filter((name) => name !== c))}
                />
                <span lang="en">{c}</span>
              </label>
            ))}
          </fieldset>
        </>
      ) : needsTwo ? (
        <>
          <div className="field">
            <label htmlFor="x-col">{t(proc === "contingency" || proc === "bar" ? "Row variable" : "X variable")}</label>
            <select id="x-col" value={x} onChange={(e) => setX(e.target.value)}>
              {choices.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="y-col">{t(proc === "contingency" || proc === "bar" ? "Column variable" : "Y variable")}</label>
            <select id="y-col" value={y} onChange={(e) => setY(e.target.value)}>
              {choices.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
        </>
      ) : (

        <div className="field">
          <label htmlFor="one-col">{t("Column")}</label>
          <select id="one-col" value={column} onChange={(e) => setColumn(e.target.value)}>
            {choices.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {proc === "summary" && props.numericColumns.length > 1 && (
        <fieldset className="sample-cols">
          <legend>{t("Additional columns")}</legend>
          {props.numericColumns.filter((c) => c !== column).map((c) => (
            <label key={c} className="check">
              <input
                type="checkbox"
                checked={summaryColumns.includes(c)}
                onChange={(e) => setSummaryColumns((current) => e.target.checked ? [...current, c] : current.filter((name) => name !== c))}
              />
              <span lang="en">{c}</span>
            </label>
          ))}
        </fieldset>
      )}
      {(proc === "summary" || proc === "boxplot" || proc === "scatter") && (
        <div className="field">
          <label htmlFor="group-col">{t("Group by (optional)")}</label>
          <select id="group-col" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t("No grouping")}</option>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {proc === "frequency" && (
        <>
          <label className="check"><input type="checkbox" checked={binNumeric} onChange={(e) => {
            const checked = e.target.checked;
            setBinNumeric(checked);
            if (!checked) return;
            const index = props.columns.indexOf(column);
            const values = collectNumeric(index < 0 ? [] : props.rows.map((row) => row[index] ?? "")).values;
            const defaults = niceHistogramDefaults(values);
            setBinStart(String(defaults.start));
            setBinWidth(String(defaults.width));
          }} /> {t("Grouped frequency table (class intervals)")}</label>
          <p className="note">{t("For numeric data, check Grouped frequency table to set a start and class width. Leave it unchecked for one row per distinct value.")}</p>
          {binNumeric && (
            <>
              <div className="field">
                <label htmlFor="freq-start">{t("Start at")}</label>
                <input id="freq-start" value={binStart} onChange={(e) => setBinStart(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="freq-width">{t("Width")}</label>
                <input id="freq-width" value={binWidth} onChange={(e) => setBinWidth(e.target.value)} />
              </div>
            </>
          )}
        </>
      )}
      {(proc === "bar" || proc === "pie") && (
        <label className="check"><input type="checkbox" checked={pareto} onChange={(e) => setPareto(e.target.checked)} /> {t("Order by count descending")}</label>
      )}
      {proc === "bar" && !chartSummary && (
        <label className="check"><input type="checkbox" checked={stacked} onChange={(e) => setStacked(e.target.checked)} /> {t("Stacked bars")}</label>
      )}
      {proc === "timeseries" && (
        <div className="field">
          <label htmlFor="time-col">{t("Time or index column (optional)")}</label>
          <select id="time-col" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t("Row index")}</option>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      <WhereFields columns={props.columns} draft={whereDraft} onChange={setWhereDraft} />
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="btnrow dialog-actions">
        <button type="button" className="secondary" onClick={props.onClose}>{t("Cancel")}</button>
        <button
          type="button"
          onClick={() => {
            if (proc === "contingency" && summaryTable) {
              const selectedCounts = countColumns.length >= 2 ? countColumns : props.numericColumns.slice(0, 2);
              if (!x || selectedCounts.length < 2) {
                setError(t("Choose a row-label column and at least two count columns."));
                return;
              }
              props.onCompute({
                kind: "contingency",
                title: props.item.label,
                x,
                countColumns: selectedCounts,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if (needsTwo && (!x || !y)) {
              setError(t("Choose both variables."));
              return;
            }
            if (proc === "summary") {
              if (!column) {
                setError(t("Choose a column."));
                return;
              }
              const chosen = [column, ...summaryColumns.filter((name) => name !== column)];
              props.onCompute({
                kind: "summary",
                title: props.item.label,
                column,
                columns: group ? undefined : chosen,
                group: group || undefined,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if ((proc === "bar" || proc === "pie") && chartSummary) {
              if (!x || !y) {
                setError(t("Choose a category column and a count column."));
                return;
              }
              props.onCompute({
                kind: proc as ResultKind,
                title: props.item.label,
                column: x,
                countColumn: y,
                pareto,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if (!needsTwo && !column) {
              setError(t("Choose a column."));
              return;
            }
            props.onCompute({
              kind: proc as ResultKind,
              title: props.item.label,
              column: proc === "bar" ? x : column,
              x,
              y: proc === "bar" ? y : y,
              group: group || undefined,
              stacked,
              binStart: proc === "frequency" && binNumeric ? Number(binStart) : undefined,
              binWidth: proc === "frequency" && binNumeric ? Number(binWidth) : undefined,
              pareto: (proc === "bar" || proc === "pie") ? pareto : undefined,
              where: whereFromDraft(whereDraft) ?? undefined,
            });
          }}
        >
          {t("Compute")}
        </button>
      </div>
    </ModalDialog>
  );
}

