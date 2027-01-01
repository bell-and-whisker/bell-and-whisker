import { parseDelimited } from "../data/csv";
import surveySpec from "./class-survey.json";
import { kAnonymityFlags } from "./k-anonymity";

export interface SurveyQuestionSpec {
  id: string;
  label: string;
  type: "number" | "choice";
  units?: string;
  options?: string[];
}

export const CLASS_SURVEY = surveySpec as { title: string; questions: SurveyQuestionSpec[] };

const DROP = new Set([
  "name", "id", "sis_id", "sisid", "sis_login_id", "login_id", "section", "section_id", "sectionid",
  "section_sis_id", "sectionsisid", "sectionsisids", "root_account", "attempt", "submitted", "started",
  "finished", "elapsedtime", "time_elapsed", "time elapsed", "score", "overallscore", "overall_score",
  "overall score", "n_correct", "n correct", "numberofcorrect", "n_incorrect", "n incorrect",
  "numberofincorrect", "noresponse", "no_response", "no response", "points", "points_possible",
  "earnedpoints", "earned_points", "points earned", "status", "itemtype", "item_type", "item type",
  "itemid", "item_id", "item id",
]);

export type CanvasColumnType = "number" | "choice";

export interface CanvasColumn {
  name: string;
  type: CanvasColumnType;
  sourceHeader: string;
}

export interface CanvasImportResult {
  columns: CanvasColumn[];
  rawRows: string[][];
  rows: string[][];
  responses: number;
  droppedBlank: number;
  unparsedNumbers: number;
  source: "classic" | "new-quizzes" | "unknown";
}

function norm(header: string): string {
  return header.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\s+/g, " ");
}

function cleanHeader(header: string): string {
  return header.replace(/^\d+\s*:\s*/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

/** Short unique snake_case name from question text. Known class-survey labels keep their short ids. */
export function shortColumnName(header: string): string | null {
  const cleaned = cleanHeader(header);
  const lower = cleaned.toLowerCase();
  for (const question of CLASS_SURVEY.questions) {
    if (lower === question.id || lower === question.label.toLowerCase()) return question.id;
    if (lower.startsWith(question.label.toLowerCase())) return question.id;
  }
  const words = cleaned.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  let name = "";
  for (const word of words) {
    const next = name ? `${name}_${word}` : word;
    if (name && next.length > 32) break;
    name = next;
  }
  if (/^\d/.test(name)) name = `q_${name}`;
  return name || null;
}

function isDropHeader(header: string): boolean {
  const key = norm(header);
  if (!key) return true;
  if (DROP.has(key) || DROP.has(key.replace(/ /g, "_"))) return true;
  return /^\d+(\.\d+)?$/.test(header.trim());
}

function looksLikeCanvas(headers: string[]): boolean {
  const keys = headers.map(norm);
  const classic = headers.some((header) => /^\d+\s*:/.test(header.trim()));
  const bookkeeping = keys.some((key) => ["name", "id", "sis_id", "sisid", "attempt", "submitted", "score"].includes(key));
  const items = keys.some((key) => key === "itemid" || key === "item id" || key === "student response" || key === "earnedpoints");
  const questions = headers.filter((header) => !isDropHeader(header)).length;
  return classic || items || (bookkeeping && questions > 0);
}

function canonicalChoice(value: string, sourceHeader: string): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  const question = CLASS_SURVEY.questions.find((entry) => entry.label.toLowerCase() === sourceHeader.toLowerCase() || entry.id === sourceHeader);
  const match = question?.options?.find((option) => option.toLowerCase() === trimmed.toLowerCase());
  return match ?? trimmed;
}

/** Parse a survey number. Returns "" for a blank, the number text, or null when the text is not a number. */
export function parseSurveyNumber(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  let text = trimmed.toLowerCase().replace(/\u00a0/g, " ");
  text = text.replace(/\b(hours?|hrs?|minutes?|mins?|inches|inch|units?)\b\.?/g, " ").trim();
  if (/^-?\d+,\d{1,2}$/.test(text)) text = text.replace(",", ".");
  else text = text.replace(/,/g, "");
  const match = text.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? String(n) : null;
}

function inferType(values: string[]): CanvasColumnType {
  const filled = values.map((value) => value.trim()).filter(Boolean);
  if (filled.length === 0) return "choice";
  const numeric = filled.filter((value) => parseSurveyNumber(value) !== null).length;
  return numeric * 2 >= filled.length ? "number" : "choice";
}

function uniqueNames(names: string[]): string[] {
  const used = new Map<string, number>();
  return names.map((name) => {
    const count = used.get(name) ?? 0;
    used.set(name, count + 1);
    return count === 0 ? name : `${name}_${count + 1}`;
  });
}

export function applyCanvasColumns(columns: CanvasColumn[], rawRows: string[][]): { rows: string[][]; unparsedNumbers: number } {
  let unparsedNumbers = 0;
  const rows = rawRows.map((raw) => columns.map((column, index) => {
    const value = raw[index] ?? "";
    if (column.type !== "number") return canonicalChoice(value, column.sourceHeader);
    const parsed = parseSurveyNumber(value);
    if (parsed === null) {
      unparsedNumbers += 1;
      return "";
    }
    return parsed;
  }));
  return { rows, unparsedNumbers };
}

export function canvasPrivacyFlags(columns: CanvasColumn[], rows: string[][]): string[] {
  return kAnonymityFlags(columns.map((column) => column.name), rows, columns.map((column) => column.type === "choice"));
}

export function isCanvasSurveyCsv(text: string): boolean {
  try {
    const rows = parseDelimited(text);
    return rows.length > 0 && looksLikeCanvas(rows[0]);
  } catch {
    return false;
  }
}

export function parseCanvasSurveyCsv(text: string): CanvasImportResult {
  const table = parseDelimited(text);
  if (table.length < 1) throw new Error("The Canvas survey file is empty.");
  const headers = table[0];
  if (!looksLikeCanvas(headers)) throw new Error("This file does not look like a Canvas Student Analysis CSV.");
  const classic = headers.some((header) => /^\d+\s*:/.test(header.trim()));
  const newQuizzes = headers.map(norm).some((header) => header === "itemid" || header === "item id" || header === "student response" || header === "earnedpoints");

  const keep: Array<{ index: number; header: string }> = [];
  for (const [index, header] of headers.entries()) {
    if (isDropHeader(header)) continue;
    if (!shortColumnName(header)) continue;
    keep.push({ index, header });
  }
  if (keep.length === 0) throw new Error("The Canvas survey file has no question columns.");

  const names = uniqueNames(keep.map((item) => shortColumnName(item.header) ?? "question"));
  let droppedBlank = 0;
  const rawRows: string[][] = [];
  for (const raw of table.slice(1)) {
    if (raw.every((cell) => cell.trim() === "")) {
      droppedBlank += 1;
      continue;
    }
    const row = keep.map((item) => raw[item.index] ?? "");
    if (row.every((cell) => cell.trim() === "")) {
      droppedBlank += 1;
      continue;
    }
    rawRows.push(row);
  }

  const columns: CanvasColumn[] = names.map((name, index) => ({
    name,
    type: inferType(rawRows.map((row) => row[index] ?? "")),
    sourceHeader: cleanHeader(keep[index].header),
  }));
  const folded = rawRows.map((row) => row.slice());
  columns.forEach((column, index) => {
    if (column.type !== "choice") return;
    const seen = new Map<string, string>();
    for (const row of folded) {
      const value = canonicalChoice(row[index] ?? "", column.sourceHeader);
      if (!value) {
        row[index] = "";
        continue;
      }
      const key = value.toLowerCase();
      if (!seen.has(key)) seen.set(key, value);
      row[index] = seen.get(key) ?? value;
    }
  });
  const applied = applyCanvasColumns(columns, folded);
  return {
    columns,
    rawRows: folded,
    rows: applied.rows,
    responses: applied.rows.length,
    droppedBlank,
    unparsedNumbers: applied.unparsedNumbers,
    source: classic ? "classic" : newQuizzes ? "new-quizzes" : "unknown",
  };
}

export function canvasImportSummary(result: Pick<CanvasImportResult, "responses" | "columns" | "droppedBlank" | "unparsedNumbers">): string {
  const rowWord = result.droppedBlank === 1 ? "row" : "rows";
  const valueWord = result.unparsedNumbers === 1 ? "value" : "values";
  const names = result.columns.map((column) => column.name).join(", ");
  return `Imported ${result.responses} responses. Columns: ${names}. Dropped ${result.droppedBlank} blank ${rowWord}. Left ${result.unparsedNumbers} unreadable numeric ${valueWord} blank.`;
}
