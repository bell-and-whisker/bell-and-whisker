import { useMemo, useState } from "react";
import { tableToCsv } from "../data/csv";
import {
  applyCanvasColumns,
  canvasImportSummary,
  canvasPrivacyFlags,
  type CanvasColumn,
  type CanvasImportResult,
} from "../survey/canvas-analysis";
import { mergeSmallCategories, suppressSmallCategories } from "../survey/k-anonymity";
import { ModalDialog } from "./ModalDialog";

export function CanvasImportReview(props: {
  initial: CanvasImportResult;
  returnFocus: HTMLElement | null;
  onAnnounce: (message: string) => void;
  onCancel: () => void;
  onOpen: (columns: string[], rows: string[][], csv: string, stricter: boolean) => void;
  onSave: (csv: string) => void;
}) {
  const [columns, setColumns] = useState<CanvasColumn[]>(props.initial.columns);
  const [rawRows, setRawRows] = useState(props.initial.rawRows);
  const [stricter, setStricter] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmIdentity, setConfirmIdentity] = useState(false);
  const [dropEssays, setDropEssays] = useState(true);
  const applied = useMemo(() => applyCanvasColumns(columns, rawRows), [columns, rawRows]);
  const flags = useMemo(() => canvasPrivacyFlags(columns, applied.rows, stricter), [columns, applied.rows, stricter]);
  const summary = canvasImportSummary({
    responses: applied.rows.length,
    columns,
    droppedBlank: props.initial.droppedBlank,
    unparsedNumbers: applied.unparsedNumbers,
    droppedEarlierAttempts: props.initial.droppedEarlierAttempts,
  });
  const categorical = columns.map((column) => column.type === "choice");

  function privacyMessage(): string {
    if (flags.length === 0) {
      return stricter
        ? "Privacy check: every category and pair has at least 5 responses."
        : "Privacy check: every category has at least 5 responses.";
    }
    return `Privacy check: ${flags.length} ${flags.length === 1 ? "category has" : "categories have"} fewer than 5 responses. You can open the table now. Saving or sharing asks you to merge small categories into Other, suppress them, or confirm.`;
  }

  function updateColumn(index: number, patch: Partial<CanvasColumn>) {
    setColumns((current) => current.map((column, columnIndex) => columnIndex === index ? { ...column, ...patch } : column));
    setConfirmSave(false);
  }

  function applyPrivacy(kind: "merge" | "suppress") {
    const nextRows = kind === "merge"
      ? mergeSmallCategories(columns.map((column) => column.name), applied.rows, categorical)
      : suppressSmallCategories(columns.map((column) => column.name), applied.rows, categorical);
    setRawRows(nextRows);
    setConfirmSave(false);
    const nextFlags = canvasPrivacyFlags(columns, nextRows, stricter);
    props.onAnnounce(nextFlags.length === 0
      ? `${kind === "merge" ? "Merged" : "Suppressed"} small categories. ${privacyClearMessage(stricter)}`
      : `${kind === "merge" ? "Merged" : "Suppressed"} small categories. ${nextFlags.length} privacy flags remain.`);
  }

  function cleanedCsv(): string {
    const keep = columns.map((column, index) => ({ column, index })).filter((item) => !(dropEssays && item.column.type === "text"));
    return tableToCsv(keep.map((item) => item.column.name), applied.rows.map((row) => keep.map((item) => row[item.index] ?? "")));
  }

  function requestSave(anyway: boolean) {
    if (flags.length > 0 && !anyway) {
      setConfirmSave(true);
      props.onAnnounce(`${privacyMessage()} Choose merge, suppress, or I understand, save anyway.`);
      return;
    }
    props.onSave(cleanedCsv());
  }

  return (
    <ModalDialog labelledBy="canvas-import-h" returnFocus={props.returnFocus} onClose={props.onCancel}>
      <h2 id="canvas-import-h">Import Canvas survey results</h2>
      <p>{summary}</p>
      {props.initial.identityWarnings.length > 0 && (
        <div className="alert" role="alert">
          <strong>Identity check:</strong> a remaining answer may still identify a student. Review it before opening.
          <ul>{props.initial.identityWarnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </div>
      )}
      <p className="note">Names, Canvas IDs, sections, attempts, timestamps, and scores are not included. Rename a column or change its type before opening.</p>
      <div className="tablewrap" tabIndex={0} role="region" aria-label="Canvas survey columns">
        <table>
          <caption>Columns to open</caption>
          <thead>
            <tr>
              <th scope="col">Question</th>
              <th scope="col">Column name</th>
              <th scope="col">Type</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column, index) => (
              <tr key={`${column.sourceHeader}-${index}`}>
                <td>{column.sourceHeader}</td>
                <td>
                  <label className="vh" htmlFor={`canvas-col-${index}`}>Column name for {column.sourceHeader}</label>
                  <input
                    id={`canvas-col-${index}`}
                    value={column.name}
                    onChange={(event) => updateColumn(index, { name: event.target.value.replace(/\s+/g, "_") })}
                  />
                </td>
                <td>
                  <label className="vh" htmlFor={`canvas-type-${index}`}>Type for {column.sourceHeader}</label>
                  <select
                    id={`canvas-type-${index}`}
                    value={column.type}
                    onChange={(event) => updateColumn(index, { type: event.target.value === "number" ? "number" : event.target.value === "text" ? "text" : "choice" })}
                  >
                    <option value="number">Numeric</option>
                    <option value="choice">Categorical</option>
                    <option value="text">Text</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <label>
          <input
            type="checkbox"
            checked={stricter}
            onChange={(event) => { setStricter(event.target.checked); setConfirmSave(false); }}
          />
          {" "}Stricter check: also flag pairwise combinations
        </label>
      </p>
      {flags.length > 0 ? (
        <div className="alert" role="alert">
          <strong>Privacy check:</strong> some {stricter ? "categories or combinations" : "categories"} have fewer than 5 responses. You can open the table now.
          <ul>{flags.map((flag) => <li key={flag}>{flag}</li>)}</ul>
        </div>
      ) : (
        <p className="note">{privacyClearMessage(stricter)}</p>
      )}
      {columns.some((column) => column.type === "text") && (
        <p>
          <label>
            <input type="checkbox" checked={dropEssays} onChange={(event) => setDropEssays(event.target.checked)} />
            {" "}Drop essay columns
          </label>
        </p>
      )}
      {confirmSave && flags.length > 0 && (
        <p className="note">Saving shares this table. Merge small categories into Other, suppress them, or confirm that you want to save anyway.</p>
      )}
      <div className="btnrow">
        <button type="button" className="secondary" onClick={() => applyPrivacy("merge")}>Merge small categories into Other</button>
        <button type="button" className="secondary" onClick={() => applyPrivacy("suppress")}>Suppress small categories</button>
        <button type="button" className="secondary" onClick={() => requestSave(false)}>Save cleaned CSV</button>
        {confirmSave && flags.length > 0 && (
          <button type="button" className="secondary" onClick={() => requestSave(true)}>I understand, save anyway</button>
        )}
        {confirmIdentity && props.initial.identityWarnings.length > 0 && (
          <button
            type="button"
            onClick={() => props.onOpen(columns.map((column) => column.name), applied.rows, cleanedCsv(), stricter)}
          >
            I understand, open anyway
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (props.initial.identityWarnings.length > 0 && !confirmIdentity) {
              setConfirmIdentity(true);
              props.onAnnounce(`Identity check: ${props.initial.identityWarnings.join(" ")} Review the answers before opening.`);
              return;
            }
            props.onOpen(columns.map((column) => column.name), applied.rows, cleanedCsv(), stricter);
          }}
        >
          Open dataset
        </button>
        <button type="button" className="secondary" onClick={props.onCancel}>Cancel</button>
      </div>
    </ModalDialog>
  );
}

function privacyClearMessage(stricter: boolean): string {
  return stricter
    ? "Privacy check: every category and pair has at least 5 responses."
    : "Privacy check: every category has at least 5 responses.";
}
