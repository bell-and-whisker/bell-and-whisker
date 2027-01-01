import { parseDelimited } from "../data/csv";
import surveySpec from "./class-survey.json";

export interface SurveyQuestionSpec {
  id: string;
  label: string;
  type: "number" | "choice";
  units?: string;
  options?: string[];
}

export const CLASS_SURVEY = surveySpec as { title: string; questions: SurveyQuestionSpec[] };

const DROP = new Set([
  "name", "id", "sis_id", "sisid", "section", "section_id", "sectionid", "section_sis_id", "sectionsisid", "sectionsisids",
  "root_account", "attempt", "submitted", "started", "finished", "elapsedtime", "time_elapsed", "time elapsed",
  "score", "overallscore", "overall_score", "overall score", "n_correct", "n correct", "numberofcorrect",
  "n_incorrect", "n incorrect", "numberofincorrect", "noresponse", "no_response", "no response",
  "points", "points_possible", "earnedpoints", "earned_points", "points earned", "status",
  "itemtype", "item_type", "item type", "itemid", "item_id", "item id",
]);

export interface CanvasImportResult {
  columns: string[];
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

function shortName(header: string): string | null {
  const cleaned = cleanHeader(header);
  const lower = cleaned.toLowerCase();
  for (const question of CLASS_SURVEY.questions) {
    if (lower === question.id || lower === question.label.toLowerCase()) return question.id;
    if (lower.startsWith(question.label.toLowerCase())) return question.id;
    if (lower.includes(question.id)) return question.id;
  }
  if (!cleaned) return null;
  return cleaned.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || null;
}

function isDropHeader(header: string): boolean {
  const key = norm(header);
  if (DROP.has(key) || DROP.has(key.replace(/ /g, "_"))) return true;
  return /^\d+(\.\d+)?$/.test(header.trim());
}

function looksLikeCanvas(headers: string[]): boolean {
  const keys = headers.map(norm);
  const classic = headers.some((header) => /^\d+\s*:/.test(header.trim()));
  const named = keys.some((key) => ["name", "sis_id", "sisid", "attempt", "submitted"].includes(key));
  const items = keys.some((key) => key === "itemid" || key === "item id" || key === "student response" || key === "earnedpoints");
  const labeled = headers.some((header) => CLASS_SURVEY.questions.some((question) => header.toLowerCase().includes(question.label.toLowerCase()) || header.toLowerCase().includes(question.id)));
  return classic || (named && (items || labeled));
}

function canonicalChoice(question: SurveyQuestionSpec | undefined, value: string): string {
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!question?.options) return trimmed;
  return question.options.find((option) => option.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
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

  const keep: Array<{ index: number; column: string }> = [];
  for (const [index, header] of headers.entries()) {
    if (isDropHeader(header)) continue;
    const mapped = shortName(header);
    if (!mapped) continue;
    const known = CLASS_SURVEY.questions.some((question) => question.id === mapped);
    if (known || /^\d+\s*:/.test(header.trim()) || newQuizzes) keep.push({ index, column: mapped });
  }

  const used = new Map<string, number>();
  const columns = keep.map((item) => {
    const count = used.get(item.column) ?? 0;
    used.set(item.column, count + 1);
    return count === 0 ? item.column : `${item.column}_${count + 1}`;
  });

  let droppedBlank = 0;
  let unparsedNumbers = 0;
  const rows: string[][] = [];
  for (const raw of table.slice(1)) {
    if (raw.every((cell) => cell.trim() === "")) {
      droppedBlank += 1;
      continue;
    }
    const row = keep.map((item, columnIndex) => {
      const question = CLASS_SURVEY.questions.find((entry) => entry.id === columns[columnIndex]);
      const value = raw[item.index] ?? "";
      if (question?.type === "number") {
        const parsed = parseSurveyNumber(value);
        if (parsed === null) {
          unparsedNumbers += 1;
          return "";
        }
        return parsed;
      }
      return canonicalChoice(question, value);
    });
    if (row.every((cell) => cell === "")) {
      droppedBlank += 1;
      continue;
    }
    rows.push(row);
  }

  return {
    columns,
    rows,
    responses: rows.length,
    droppedBlank,
    unparsedNumbers,
    source: classic ? "classic" : newQuizzes ? "new-quizzes" : "unknown",
  };
}

export function canvasImportSummary(result: CanvasImportResult): string {
  const rowWord = result.droppedBlank === 1 ? "row" : "rows";
  const valueWord = result.unparsedNumbers === 1 ? "value" : "values";
  return `Imported ${result.responses} responses. Columns: ${result.columns.join(", ")}. Dropped ${result.droppedBlank} blank ${rowWord}. Left ${result.unparsedNumbers} unreadable numeric ${valueWord} blank.`;
}
