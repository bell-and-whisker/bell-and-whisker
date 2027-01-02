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

export type CanvasColumnType = "number" | "choice" | "text";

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
  identityWarnings: string[];
  droppedEarlierAttempts: number;
  strippedColumns: string[];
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

function identifierKey(header: string): string {
  return header.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** Canvas identity columns, matched without regard to case, spaces, or punctuation. */
export function isIdentifyingHeader(header: string): boolean {
  const key = identifierKey(header);
  if (!key) return false;
  const known = new Set([
    "name", "studentname", "username", "sortablename", "sortable",
    "id", "userid", "canvasuserid", "canvasid", "studentid",
    "sisid", "sisuserid", "sislogin", "sisloginid", "login", "loginid",
    "email", "emailaddress", "studentemail", "useremail",
    "section", "sections", "sectionid", "sectionname", "sectionsisid", "sectionids",
  ]);
  if (known.has(key)) return true;
  const words = norm(header).split(" ").filter(Boolean);
  if (words.length > 4) return false;
  if (key.startsWith("sis")) return true;
  if (key.includes("loginid") || key === "login" || key.endsWith("login")) return true;
  if (key.includes("email")) return true;
  if (key.includes("section")) return true;
  if (key.includes("sortable")) return true;
  if (key.endsWith("userid")) return true;
  return false;
}

function isNameHeader(header: string): boolean {
  const key = identifierKey(header);
  return key === "name" || key === "studentname" || key === "username" || key === "sortablename" || key.includes("sortablename");
}

function isDropHeader(header: string): boolean {
  const key = norm(header);
  if (!key) return true;
  if (isIdentifyingHeader(header)) return true;
  if (DROP.has(key) || DROP.has(key.replace(/ /g, "_"))) return true;
  return /^\d+(\.\d+)?$/.test(header.trim());
}

const EMAIL_LIKE = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export function identityWarnings(columns: CanvasColumn[], rows: string[][], strippedNames: string[]): string[] {
  const warnings: string[] = [];
  const names = strippedNames.map((name) => name.trim().toLowerCase()).filter((name) => name.length >= 3);
  columns.forEach((column, index) => {
    for (const row of rows) {
      const value = (row[index] ?? "").trim();
      if (!value) continue;
      if (EMAIL_LIKE.test(value)) {
        warnings.push(`${column.name} contains an email-like value.`);
        break;
      }
    }
    for (const row of rows) {
      const value = (row[index] ?? "").trim().toLowerCase();
      if (value && names.some((name) => value === name || value.includes(name))) {
        warnings.push(`${column.name} contains a name that was removed from the Canvas file.`);
        break;
      }
    }
  });
  return warnings;
}

function canvasExportMarks(headers: string[]): number {
  const keys = new Set(headers.map((header) => identifierKey(header)));
  const marks = ["name", "id", "sisid", "section", "submitted", "attempt"];
  return marks.filter((mark) => keys.has(mark) || (mark === "sisid" && [...keys].some((key) => key.startsWith("sis"))) || (mark === "section" && [...keys].some((key) => key.includes("section")))).length;
}

function looksLikeCanvas(headers: string[]): boolean {
  const keys = headers.map(norm);
  const classic = headers.some((header) => /^\d+\s*:/.test(header.trim()));
  const items = keys.some((key) => key === "itemid" || key === "item id" || key === "student response" || key === "earnedpoints");
  const questions = headers.filter((header) => !isDropHeader(header)).length;
  const marks = canvasExportMarks(headers);
  // A lone id column is a normal data table, not a Canvas export.
  if (classic && (marks >= 2 || keys.includes("submitted") || keys.includes("score") || questions > 0)) return true;
  if (items && (marks >= 2 || questions > 0)) return true;
  return marks >= 4 && questions > 0;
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

function inferType(values: string[], itemType = ""): CanvasColumnType {
  if (/essay|file.?upload/i.test(itemType)) return "text";
  const filled = values.map((value) => value.trim()).filter(Boolean);
  if (filled.length === 0) return "choice";
  const numeric = filled.filter((value) => parseSurveyNumber(value) !== null).length;
  if (numeric * 2 >= filled.length) return "number";
  const long = filled.filter((value) => value.length > 40).length;
  return long * 2 >= filled.length ? "text" : "choice";
}

function isGenericResponseHeader(header: string): boolean {
  const key = identifierKey(header);
  return key === "response" || key === "studentresponse";
}

/** One response column per question when New Quizzes repeats Item ID, response, and points. */
function questionColumns(headers: string[]): Array<{ index: number; header: string; itemType: string }> | null {
  const responseIndexes = headers.map((header, index) => isGenericResponseHeader(header) ? index : -1).filter((index) => index >= 0);
  if (responseIndexes.length < 2) return null;
  return responseIndexes.map((index, order) => {
    let itemType = "";
    for (let cursor = index - 1; cursor >= 0; cursor--) {
      if (identifierKey(headers[cursor] ?? "") === "itemid") break;
      if (identifierKey(headers[cursor] ?? "") === "itemtype") itemType = "";
    }
    for (let cursor = Math.max(0, index - 3); cursor < Math.min(headers.length, index + 4); cursor++) {
      if (identifierKey(headers[cursor] ?? "") === "itemtype") {
        itemType = "item-type-column";
        break;
      }
    }
    return { index, header: `Question ${order + 1}`, itemType, typeIndex: headers.findIndex((header, cursor) => Math.abs(cursor - index) <= 3 && identifierKey(header) === "itemtype") };
  }).map((item) => ({ index: item.index, header: item.header, itemType: item.typeIndex >= 0 ? `col:${item.typeIndex}` : item.itemType }));
}

function keepLatestAttempts(headers: string[], rows: string[][]): { rows: string[][]; dropped: number } {
  const keys = headers.map(norm);
  const idAt = keys.findIndex((key) => key === "id" || key === "sis id" || key === "sisid" || key === "sis_id");
  const attemptAt = keys.findIndex((key) => key === "attempt" || key === "submission attempts");
  if (idAt < 0 || attemptAt < 0) return { rows, dropped: 0 };
  const submittedAt = keys.findIndex((key) => key === "submitted");
  const best = new Map<string, { row: string[]; attempt: number; submitted: string }>();
  let dropped = 0;
  for (const row of rows) {
    const id = (row[idAt] ?? "").trim();
    if (!id) continue;
    const attempt = Number(row[attemptAt] ?? "1") || 1;
    const submitted = submittedAt >= 0 ? (row[submittedAt] ?? "") : "";
    const previous = best.get(id);
    if (!previous) {
      best.set(id, { row, attempt, submitted });
      continue;
    }
    dropped += 1;
    if (attempt > previous.attempt || (attempt === previous.attempt && submitted > previous.submitted)) {
      best.set(id, { row, attempt, submitted });
    }
  }
  if (best.size === 0) return { rows, dropped: 0 };
  const kept = new Set([...best.values()].map((entry) => entry.row));
  return { rows: rows.filter((row) => kept.has(row) || !(row[idAt] ?? "").trim()), dropped };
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
    if (column.type === "text") return value.replace(/\s+/g, " ").trim();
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

export function canvasPrivacyFlags(columns: CanvasColumn[], rows: string[][], includePairs = false): string[] {
  return kAnonymityFlags(columns.map((column) => column.name), rows, columns.map((column) => column.type === "choice"), includePairs);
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
  const latest = keepLatestAttempts(headers, table.slice(1));

  const wide = questionColumns(headers);
  const keep: Array<{ index: number; header: string; itemType: string }> = [];
  const nameIndexes: number[] = [];
  for (const [index, header] of headers.entries()) {
    if (isNameHeader(header)) nameIndexes.push(index);
  }
  if (wide) {
    keep.push(...wide);
  } else {
    for (const [index, header] of headers.entries()) {
      if (isDropHeader(header)) continue;
      if (!shortColumnName(header)) continue;
      keep.push({ index, header, itemType: "" });
    }
  }
  if (keep.length === 0) throw new Error("The Canvas survey file has no question columns.");
  const keptIndexes = new Set(keep.map((item) => item.index));
  const strippedColumns = headers.filter((_, index) => !keptIndexes.has(index)).map((header) => header.trim()).filter(Boolean);

  const names = uniqueNames(keep.map((item) => shortColumnName(item.header) ?? "question"));
  let droppedBlank = 0;
  const rawRows: string[][] = [];
  for (const raw of latest.rows) {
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

  const columns: CanvasColumn[] = names.map((name, index) => {
    const typeRef = keep[index].itemType;
    const typeIndex = typeRef.startsWith("col:") ? Number(typeRef.slice(4)) : -1;
    const itemType = typeIndex >= 0 ? (latest.rows.find((row) => (row[typeIndex] ?? "").trim())?.[typeIndex] ?? "") : typeRef;
    return {
      name,
      type: inferType(rawRows.map((row) => row[index] ?? ""), itemType),
      sourceHeader: cleanHeader(keep[index].header),
    };
  });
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
  const strippedNames = table.slice(1).flatMap((raw) => nameIndexes.map((index) => raw[index] ?? ""));
  return {
    columns,
    rawRows: folded,
    rows: applied.rows,
    responses: applied.rows.length,
    droppedBlank,
    unparsedNumbers: applied.unparsedNumbers,
    source: classic ? "classic" : newQuizzes ? "new-quizzes" : "unknown",
    identityWarnings: identityWarnings(columns, applied.rows, strippedNames),
    droppedEarlierAttempts: latest.dropped,
    strippedColumns,
  };
}

export function canvasImportSummary(result: Pick<CanvasImportResult, "responses" | "columns" | "droppedBlank" | "unparsedNumbers"> & { droppedEarlierAttempts?: number; strippedColumns?: string[] }): string {
  const rowWord = result.droppedBlank === 1 ? "row" : "rows";
  const valueWord = result.unparsedNumbers === 1 ? "value" : "values";
  const names = result.columns.map((column) => column.name).join(", ");
  const attempts = result.droppedEarlierAttempts
    ? ` Kept the latest attempt for each student and dropped ${result.droppedEarlierAttempts} earlier ${result.droppedEarlierAttempts === 1 ? "attempt" : "attempts"}.`
    : "";
  const removed = result.strippedColumns && result.strippedColumns.length > 0
    ? ` Removed columns: ${result.strippedColumns.join(", ")}.`
    : "";
  return `Imported ${result.responses} responses. Columns: ${names}. Dropped ${result.droppedBlank} blank ${rowWord}. Left ${result.unparsedNumbers} unreadable numeric ${valueWord} blank.${attempts}${removed}`;
}
