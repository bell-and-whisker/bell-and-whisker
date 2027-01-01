import { useState } from "react";
import {
  binColumn,
  computeColumn,
  filterRows,
  randomNormalColumn,
  randomSampleRows,
  recodeColumn,
  sequenceColumn,
  sortRows,
  stackColumns,
  unstackColumns,
} from "../stats/transform";
import { binomialColumn, discreteUniformColumn } from "../stats/simulate-counts";
import { ModalDialog } from "./ModalDialog";
import { Phrase } from "../i18n/Phrase";
import { t } from "../i18n/runtime";

export function TransformPanel(props: {
  columns: string[];
  rows: string[][];
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onApply: (columns: string[], rows: string[][], message: string) => void;
}) {
  const [tool, setTool] = useState("compute");
  const [formula, setFormula] = useState("comb(5, 2)");
  const [column, setColumn] = useState(props.columns[0] ?? "");
  const [name, setName] = useState("Result");
  const [start, setStart] = useState("0");
  const [width, setWidth] = useState("1");
  const [seed, setSeed] = useState("1");
  const [count, setCount] = useState("10");
  const [op, setOp] = useState("ge");
  const [value, setValue] = useState("0");
  const [rules, setRules] = useState("M=Male; F=Female");
  const [stackCols, setStackCols] = useState(props.columns.slice(0, 2).join(", "));
  const [valueCol, setValueCol] = useState(props.columns[1] ?? props.columns[0] ?? "");
  const [trials, setTrials] = useState("20");
  const [prob, setProb] = useState("0.5");
  const [error, setError] = useState<string | null>(null);

  function apply() {
    try {
      const col = props.columns.indexOf(column);
      if (tool === "compute") {
        const values = computeColumn(formula, props.columns, props.rows);
        props.onApply([...props.columns, name], props.rows.map((r, i) => [...r, values[i]]), `Computed ${name}.`);
      } else if (tool === "bin") {
        const values = binColumn(props.rows.map((r) => r[col] ?? ""), Number(start), Number(width));
        props.onApply([...props.columns, name], props.rows.map((r, i) => [...r, values[i]]), `Binned ${column} into ${name}.`);
      } else if (tool === "sample") {
        const next = randomSampleRows(props.rows, Number(count), Number(seed));
        props.onApply(props.columns, next, `Drew a random sample of ${next.length} rows with seed ${seed}.`);
      } else if (tool === "sequence") {
        const values = sequenceColumn(Number(start), Number(width), Number(count));
        const rows = props.rows.slice();
        while (rows.length < values.length) rows.push(props.columns.map(() => ""));
        props.onApply([...props.columns, name], rows.map((r, i) => [...r, values[i] ?? ""]), `Added sequence ${name}.`);
      } else if (tool === "random") {
        const values = randomNormalColumn(Number(count), Number(start), Number(width), Number(seed));
        const rows = props.rows.slice();
        while (rows.length < values.length) rows.push(props.columns.map(() => ""));
        props.onApply([...props.columns, name], rows.map((r, i) => [...r, values[i] ?? ""]), `Added random normal column ${name} with seed ${seed}.`);
      } else if (tool === "binomial" || tool === "uniform") {
        const values = tool === "binomial"
          ? binomialColumn(Number(count), Number(trials), Number(prob), Number(seed))
          : discreteUniformColumn(Number(count), Number(start), Number(width), Number(seed));
        const rows = props.rows.slice();
        while (rows.length < values.length) rows.push(props.columns.map(() => ""));
        const label = tool === "binomial" ? "binomial" : "discrete uniform";
        props.onApply([...props.columns, name], rows.map((r, i) => [...r, values[i] ?? ""]), `Added ${label} column ${name} with seed ${seed}.`);
      } else if (tool === "sort") {
        props.onApply(props.columns, sortRows(props.rows, col, op !== "desc"), `Sorted by ${column}.`);
      } else if (tool === "filter") {
        const next = filterRows(props.rows, col, op, value);
        props.onApply(props.columns, next, `Filtered to ${next.length} rows.`);
      } else if (tool === "recode") {
        const values = recodeColumn(props.rows.map((r) => r[col] ?? ""), rules);
        props.onApply([...props.columns, name], props.rows.map((r, i) => [...r, values[i]]), `Recoded ${column} into ${name}.`);
      } else if (tool === "stack") {
        const selected = stackCols.split(",").map((s) => s.trim()).filter(Boolean);
        const next = stackColumns(props.columns, props.rows, selected);
        props.onApply(next.columns, next.rows, `Stacked ${selected.length} columns.`);
      } else if (tool === "unstack") {
        const next = unstackColumns(props.columns, props.rows, col, props.columns.indexOf(valueCol));
        props.onApply(next.columns, next.rows, `Unstacked ${column} into ${next.columns.length} columns.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The transform could not be applied.");
    }
  }

  return (
    <ModalDialog labelledBy="xf-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="xf-h">{t("Transform & Generate")}</h2>
      <div className="field">
        <label htmlFor="xf-tool">{t("Tool")}</label>
        <select id="xf-tool" value={tool} onChange={(e) => setTool(e.target.value)}>
          <option value="compute"><Phrase text="Compute expression" /></option>
          <option value="bin"><Phrase text="Bin column" /></option>
          <option value="sample"><Phrase text="Draw random sample" /></option>
          <option value="sequence"><Phrase text="Sequence" /></option>
          <option value="random"><Phrase text="Random data" /></option>
          <option value="binomial"><Phrase text="Binomial counts" /></option>
          <option value="uniform"><Phrase text="Discrete uniform" /></option>
          <option value="sort">{t("Sort")}</option>
          <option value="filter">{t("Filter")}</option>
          <option value="recode"><Phrase text="Recode column" /></option>
          <option value="stack"><Phrase text="Stack columns" /></option>
          <option value="unstack"><Phrase text="Unstack column" /></option>
        </select>
      </div>
      {tool === "compute" && (
        <div className="field">
          <label htmlFor="xf-formula">{t("Expression")}</label>
          <input id="xf-formula" value={formula} onChange={(e) => setFormula(e.target.value)} />
          <p className="meta-line"><Phrase text="Use column names, comb(n, k), perm(n, k), and zscore(column)." /></p>
        </div>
      )}
      {(tool === "bin" || tool === "sort" || tool === "filter" || tool === "recode" || tool === "unstack") && (
        <div className="field">
          <label htmlFor="xf-col">{t("Column")}</label>
          <select id="xf-col" value={column} onChange={(e) => setColumn(e.target.value)}>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {(tool === "compute" || tool === "bin" || tool === "sequence" || tool === "random" || tool === "binomial" || tool === "uniform" || tool === "recode") && (
        <div className="field">
          <label htmlFor="xf-name">{t("New column name")}</label>
          <input id="xf-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      {(tool === "bin" || tool === "sequence" || tool === "random" || tool === "uniform") && (
        <>
          <div className="field">
            <label htmlFor="xf-start">{t(tool === "random" ? "Mean" : tool === "uniform" ? "Minimum" : "Start")}</label>
            <input id="xf-start" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="xf-width">{t(tool === "bin" ? "Bin width" : tool === "random" ? "Standard deviation" : tool === "uniform" ? "Maximum" : "Step")}</label>
            <input id="xf-width" value={width} onChange={(e) => setWidth(e.target.value)} />
          </div>
        </>
      )}
      {tool === "binomial" && (
        <>
          <div className="field">
            <label htmlFor="xf-trials">{t("Number of trials")}</label>
            <input id="xf-trials" value={trials} onChange={(e) => setTrials(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="xf-prob">{t("Success probability")}</label>
            <input id="xf-prob" value={prob} onChange={(e) => setProb(e.target.value)} />
          </div>
        </>
      )}
      {(tool === "sample" || tool === "sequence" || tool === "random" || tool === "binomial" || tool === "uniform") && (
        <div className="field">
          <label htmlFor="xf-count">{t("Count")}</label>
          <input id="xf-count" value={count} onChange={(e) => setCount(e.target.value)} />
        </div>
      )}
      {(tool === "sample" || tool === "random" || tool === "binomial" || tool === "uniform") && (
        <div className="field">
          <label htmlFor="xf-seed">{t("Seed")}</label>
          <input id="xf-seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
        </div>
      )}
      {(tool === "sort" || tool === "filter") && (
        <div className="field">
          <label htmlFor="xf-op">{t(tool === "sort" ? "Order" : "Comparison")}</label>
          <select id="xf-op" value={op} onChange={(e) => setOp(e.target.value)}>
            {tool === "sort" ? (
              <>
                <option value="asc"><Phrase text="Ascending" /></option>
                <option value="desc"><Phrase text="Descending" /></option>
              </>
            ) : (
              <>
                <option value="eq"><Phrase text="Equals" /></option>
                <option value="neq"><Phrase text="Does not equal" /></option>
                <option value="lt">{t("Less than")}</option>
                <option value="le"><Phrase text="Less than or equal" /></option>
                <option value="gt">{t("Greater than")}</option>
                <option value="ge"><Phrase text="Greater than or equal" /></option>
              </>
            )}
          </select>
        </div>
      )}
      {tool === "recode" && (
        <div className="field">
          <label htmlFor="xf-rules">{t("Recode rules")}</label>
          <input id="xf-rules" value={rules} onChange={(e) => setRules(e.target.value)} />
          <p className="meta-line"><Phrase text="Write old=new pairs separated by semicolons. Unlisted values stay the same." /></p>
        </div>
      )}
      {tool === "stack" && (
        <div className="field">
          <label htmlFor="xf-stack">{t("Columns to stack, separated by commas")}</label>
          <input id="xf-stack" value={stackCols} onChange={(e) => setStackCols(e.target.value)} />
        </div>
      )}
      {tool === "unstack" && (
        <div className="field">
          <label htmlFor="xf-value-col">{t("Value column")}</label>
          <select id="xf-value-col" value={valueCol} onChange={(e) => setValueCol(e.target.value)}>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {tool === "filter" && (
        <div className="field">
          <label htmlFor="xf-value">{t("Value")}</label>
          <input id="xf-value" value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
      )}
      {error && <p className="alert" role="alert">{t(error)}</p>}
      <div className="btnrow dialog-actions">
        <button type="button" className="secondary" onClick={props.onClose}>{t("Cancel")}</button>
        <button type="button" onClick={apply}>{t("Apply")}</button>
      </div>
    </ModalDialog>
  );
}
