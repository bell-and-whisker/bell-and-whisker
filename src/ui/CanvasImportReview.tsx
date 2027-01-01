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
  onOpen: (columns: string[], rows: string[][], csv: string) => void;
  onSave: (csv: string) => void;
}) {
  const [columns, setColumns] = useState<CanvasColumn[]>(props.initial.columns);
  const [rawRows, setRawRows] = useState(props.initial.rawRows);
  const [privacyApplied, setPrivacyApplied] = useState(false);
  const applied = useMemo(() => applyCanvasColumns(columns, rawRows), [columns, rawRows]);
  const flags = useMemo(() => canvasPrivacyFlags(columns, applied.rows), [columns, applied.rows]);
  const summary = canvasImportSummary({
    responses: applied.rows.length,
    columns,
    droppedBlank: props.initial.droppedBlank,
    unparsedNumbers: applied.unparsedNumbers,
  });

  const categorical = columns.map((column) => column.type === "choice");

  function privacyMessage(): string {
    if (flags.length === 0) return "Privacy check: every category and pair has at least 5 responses.";
    return `Privacy check: ${flags.length} categor${flags.length === 1 ? "y or combination has" : "ies or combinations have"} fewer than 5 responses. Merge small categories into Other, or suppress them, before saving or opening.`;
  }

  function updateColumn(index: number, patch: Partial<CanvasColumn>) {
    setColumns((current) => current.map((column, columnIndex) => columnIndex === index ? { ...column, ...patch } : column));
  }

  function applyPrivacy(kind: "merge" | "suppress") {
    const nextRows = kind === "merge"
      ? mergeSmallCategories(columns.map((column) => column.name), applied.rows, categorical)
      : suppressSmallCategories(columns.map((column) => column.name), applied.rows, categorical);
    setRawRows(nextRows);
    setPrivacyApplied(true);
    const nextFlags = canvasPrivacyFlags(columns, nextRows);
    props.onAnnounce(nextFlags.length === 0
      ? `${kind === "merge" ? "Merged" : "Suppressed"} small categories. Privacy check: every category and pair has at least 5 responses.`
      : `${kind === "merge" ? "Merged" : "Suppressed"} small categories. ${nextFlags.length} privacy flags remain.`);
  }

  function cleanedCsv(): string {
    return tableToCsv(columns.map((column) => column.name), applied.rows);
  }

  function guardPrivacy(): boolean {
    if (flags.length === 0) return true;
    if (privacyApplied && applied.rows.length < 5) {
      props.onAnnounce("Privacy check: this file has fewer than 5 responses, so some combinations still have fewer than 5. Small categories were already merged or suppressed.");
      return true;
    }
    props.onAnnounce(privacyMessage());
    return false;
  }

  return (
    <ModalDialog labelledBy="canvas-import-h" returnFocus={props.returnFocus} onClose={props.onCancel}>
      <h2 id="canvas-import-h">Import Canvas survey results</h2>
      <p>{summary}</p>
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
                    onChange={(event) => updateColumn(index, { type: event.target.value === "number" ? "number" : "choice" })}
                  >
                    <option value="number">Numeric</option>
                    <option value="choice">Categorical</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {flags.length > 0 ? (
        <div className="alert" role="alert">
          <strong>Privacy check:</strong> some categories or combinations have fewer than 5 responses.
          <ul>{flags.map((flag) => <li key={flag}>{flag}</li>)}</ul>
        </div>
      ) : (
        <p className="note">Privacy check: every category and pair has at least 5 responses.</p>
      )}
      <div className="btnrow">
        <button type="button" className="secondary" onClick={() => applyPrivacy("merge")}>Merge small categories into Other</button>
        <button type="button" className="secondary" onClick={() => applyPrivacy("suppress")}>Suppress small categories</button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (!guardPrivacy()) return;
            props.onSave(cleanedCsv());
          }}
        >
          Save cleaned CSV
        </button>
        <button
          type="button"
          onClick={() => {
            if (!guardPrivacy()) return;
            props.onOpen(columns.map((column) => column.name), applied.rows, cleanedCsv());
          }}
        >
          Open dataset
        </button>
        <button type="button" className="secondary" onClick={props.onCancel}>Cancel</button>
      </div>
    </ModalDialog>
  );
}
