import { useState } from "react";
import { t } from "../i18n/runtime";
import { Phrase } from "../i18n/Phrase";
import { describeWhere, encodeWhere, type WhereOp, type WhereSpec } from "../stats/where";

export interface WhereDraft {
  column: string;
  op: WhereOp;
  value: string;
  join: "and" | "or";
  column2: string;
  op2: WhereOp;
  value2: string;
}

export function emptyWhere(): WhereDraft {
  return { column: "", op: "ge", value: "", join: "and", column2: "", op2: "le", value2: "" };
}

export function encodeWhereDraft(draft: WhereDraft): string {
  return encodeWhere(whereFromDraft(draft));
}

export function draftFromWhere(where: WhereSpec | null | undefined): WhereDraft {
  const draft = emptyWhere();
  if (!where) return draft;
  draft.column = where.first.column;
  draft.op = where.first.op;
  draft.value = where.first.value;
  if (where.second && where.join) {
    draft.join = where.join;
    draft.column2 = where.second.column;
    draft.op2 = where.second.op;
    draft.value2 = where.second.value;
  }
  return draft;
}

export function whereFromDraft(draft: WhereDraft): WhereSpec | null {
  if (!draft.column || draft.value.trim() === "") return null;
  const first = { column: draft.column, op: draft.op, value: draft.value };
  if (!draft.column2 || draft.value2.trim() === "") return { first };
  return { first, join: draft.join, second: { column: draft.column2, op: draft.op2, value: draft.value2 } };
}

function OpSelect(props: { id: string; value: WhereOp; onChange: (value: WhereOp) => void }) {
  return (
    <select id={props.id} value={props.value} onChange={(e) => props.onChange(e.target.value as WhereOp)}>
      <option value="eq"><Phrase text="Equals" /></option>
      <option value="neq"><Phrase text="Does not equal" /></option>
      <option value="lt">{t("Less than")}</option>
      <option value="le"><Phrase text="Less than or equal" /></option>
      <option value="gt">{t("Greater than")}</option>
      <option value="ge"><Phrase text="Greater than or equal" /></option>
    </select>
  );
}

const WHERE_OPEN_KEY = "bw-where-open";

function readWhereOpen(): boolean {
  try {
    return localStorage.getItem(WHERE_OPEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function WhereFields(props: { columns: string[]; draft: WhereDraft; onChange: (draft: WhereDraft) => void }) {
  const set = (patch: Partial<WhereDraft>) => props.onChange({ ...props.draft, ...patch });
  const [open, setOpen] = useState(readWhereOpen);
  const spec = whereFromDraft(props.draft);
  const summary = spec ? describeWhere(spec) : t("none");
  return (
    <details
      className="fold survey-q"
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        setOpen(next);
        try { localStorage.setItem(WHERE_OPEN_KEY, next ? "1" : "0"); } catch { /* private mode */ }
      }}
    >
      <summary>{t("Where")}: {summary}</summary>
      <div className="field">
        <label htmlFor="where-col">{t("Where column")}</label>
        <select id="where-col" value={props.draft.column} onChange={(e) => set({ column: e.target.value })}>
          <option value="">{t("No condition")}</option>
          {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
        </select>
      </div>
      {props.draft.column && (
        <>
          <div className="field">
            <label htmlFor="where-op">{t("Comparison")}</label>
            <OpSelect id="where-op" value={props.draft.op} onChange={(op) => set({ op })} />
          </div>
          <div className="field">
            <label htmlFor="where-value">{t("Value")}</label>
            <input id="where-value" value={props.draft.value} onChange={(e) => set({ value: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="where-join">{t("Second condition")}</label>
            <select id="where-join" value={props.draft.join} onChange={(e) => set({ join: e.target.value as "and" | "or" })}>
              <option value="and">{t("And")}</option>
              <option value="or">{t("Or")}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="where-col2">{t("Second Where column")}</label>
            <select id="where-col2" value={props.draft.column2} onChange={(e) => set({ column2: e.target.value })}>
              <option value="">{t("No second condition")}</option>
              {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          {props.draft.column2 && (
            <>
              <div className="field">
                <label htmlFor="where-op2">{t("Second comparison")}</label>
                <OpSelect id="where-op2" value={props.draft.op2} onChange={(op2) => set({ op2 })} />
              </div>
              <div className="field">
                <label htmlFor="where-value2">{t("Second value")}</label>
                <input id="where-value2" value={props.draft.value2} onChange={(e) => set({ value2: e.target.value })} />
              </div>
            </>
          )}
        </>
      )}
      <p className="meta-line"><Phrase text="Where uses only the matching rows. The table itself stays the same." /></p>
    </details>
  );
}
