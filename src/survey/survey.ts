export const PRIVACY_NOTICE =
  "Your instructor sees who submitted your response for completion credit. Before the class dataset is shared, all names and Canvas IDs are removed and rare combinations of answers are grouped or suppressed.";

export interface SurveyQuestion {
  id: string;
  label: string;
  type: "number" | "choice" | "text";
  min?: number;
  max?: number;
  options?: string[];
  required?: boolean;
}

export interface SurveyDefinition {
  format: "bw-survey";
  schemaVersion: 1;
  surveyId: string;
  title: string;
  createdAt: string;
  salt: string;
  questions: SurveyQuestion[];
}

export interface SurveyResponse {
  format: "bw-survey-response";
  schemaVersion: 1;
  surveyId: string;
  defHash: string;
  submittedAt: string;
  answers: Record<string, string | number>;
  integrity: string;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) out[key] = sortValue(obj[key]);
    return out;
  }
  return value;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(salt: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function validateDefinition(raw: unknown): SurveyDefinition {
  if (!raw || typeof raw !== "object") throw new Error("The survey file is not a JSON object.");
  const d = raw as SurveyDefinition;
  if (d.format !== "bw-survey" || d.schemaVersion !== 1) throw new Error("This is not a Bell and Whisker survey definition.");
  const missing: string[] = [];
  if (!d.surveyId) missing.push("Survey id");
  if (!d.title) missing.push("Survey title");
  if (!d.salt) missing.push("Survey salt");
  if (!Array.isArray(d.questions) || d.questions.length === 0) missing.push("at least one question");
  if (missing.length) {
    throw new Error(`The survey definition is missing required fields: ${missing.join(", ")}.`);
  }
  const ids = new Set<string>();
  for (const q of d.questions) {
    if (!q.id || !q.label || !["number", "choice", "text"].includes(q.type)) {
      const missingQuestion = [!q.id ? "id" : "", !q.label ? "label" : "", !["number", "choice", "text"].includes(q.type) ? "valid type" : ""].filter(Boolean);
      throw new Error(`A survey question is missing required fields: ${missingQuestion.join(", ")}.`);
    }
    if (ids.has(q.id)) throw new Error(`Duplicate question id “${q.id}”.`);
    ids.add(q.id);
    if (q.type === "choice" && (!q.options || q.options.length < 2)) {
      throw new Error(`Choice question “${q.id}” needs at least two options.`);
    }
  }
  return d;
}

export function validateAnswers(def: SurveyDefinition, answers: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const q of def.questions) {
    const v = answers[q.id];
    const missing = v === undefined || v === null || v === "";
    if (missing) {
      if (q.required) errors.push(`${q.label} is required.`);
      continue;
    }
    if (q.type === "number") {
      const n = typeof v === "number" ? v : Number(v);
      if (!Number.isFinite(n)) errors.push(`${q.label} must be a number.`);
      else {
        if (q.min !== undefined && n < q.min) errors.push(`${q.label} must be at least ${q.min}.`);
        if (q.max !== undefined && n > q.max) errors.push(`${q.label} must be at most ${q.max}.`);
      }
    }
    if (q.type === "choice" && !q.options?.includes(String(v))) {
      errors.push(`${q.label} must be one of the listed choices.`);
    }
  }
  return errors;
}

export async function definitionHash(def: SurveyDefinition): Promise<string> {
  return sha256Hex(canonicalJson(def));
}

export async function signResponse(
  def: SurveyDefinition,
  answers: Record<string, string | number>,
  submittedAt = new Date().toISOString(),
): Promise<SurveyResponse> {
  const defHash = await definitionHash(def);
  const payload = canonicalJson({ surveyId: def.surveyId, defHash, answers });
  const integrity = await hmacHex(def.salt, payload);
  return {
    format: "bw-survey-response",
    schemaVersion: 1,
    surveyId: def.surveyId,
    defHash,
    submittedAt,
    answers,
    integrity,
  };
}

export async function verifyResponse(def: SurveyDefinition, raw: unknown): Promise<{ ok: boolean; response?: SurveyResponse; error?: string }> {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Response is not a JSON object." };
  const r = raw as SurveyResponse;
  if (r.format !== "bw-survey-response" || r.schemaVersion !== 1) return { ok: false, error: "Not a Bell and Whisker response file." };
  if (r.surveyId !== def.surveyId) return { ok: false, error: "Response is for a different survey." };
  const defHash = await definitionHash(def);
  if (r.defHash !== defHash) return { ok: false, error: "Response was made for a different version of this survey." };
  const answerErrors = validateAnswers(def, r.answers ?? {});
  if (answerErrors.length) return { ok: false, error: answerErrors.join(" ") };
  const payload = canonicalJson({ surveyId: def.surveyId, defHash, answers: r.answers });
  const integrity = await hmacHex(def.salt, payload);
  if (integrity !== r.integrity) return { ok: false, error: "Integrity tag does not match. The file may be damaged or edited." };
  return { ok: true, response: r };
}

/** Canvas download names often start with a student prefix. Keep the latest file per prefix, then drop the prefix. */
export function canvasStudentKey(filename: string): string {
  const base = filename.split("/").pop() ?? filename;
  const m = base.match(/^(.+?)_\d+_\d+_/);
  if (m) return m[1];
  const m2 = base.match(/^(\d+)_/);
  if (m2) return m2[1];
  return base.replace(/\.bw-resp\.json$/i, "");
}

export interface MergeResult {
  accepted: number;
  rejected: Array<{ file: string; reason: string }>;
  duplicatesDropped: number;
  rows: Array<Record<string, string | number>>;
  columns: string[];
  kFlags: string[];
}

export async function mergeResponses(
  def: SurveyDefinition,
  files: Array<{ name: string; text: string }>,
): Promise<MergeResult> {
  const rejected: Array<{ file: string; reason: string }> = [];
  const latest = new Map<string, { submittedAt: string; answers: Record<string, string | number> }>();
  let duplicatesDropped = 0;
  for (const file of files) {
    if (!file.name.toLowerCase().endsWith(".json")) {
      rejected.push({ file: file.name, reason: "Not a JSON response file." });
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(file.text);
    } catch {
      rejected.push({ file: file.name, reason: "File is not valid JSON." });
      continue;
    }
    const checked = await verifyResponse(def, parsed);
    if (!checked.ok || !checked.response) {
      rejected.push({ file: file.name, reason: checked.error ?? "Response failed validation." });
      continue;
    }
    const key = canvasStudentKey(file.name);
    const prev = latest.get(key);
    if (prev) {
      duplicatesDropped += 1;
      if (prev.submittedAt >= checked.response.submittedAt) continue;
    }
    latest.set(key, { submittedAt: checked.response.submittedAt, answers: checked.response.answers });
  }
  const columns = def.questions.map((q) => q.id);
  const rows = [...latest.values()].map((v) => {
    const row: Record<string, string | number> = {};
    for (const id of columns) row[id] = v.answers[id] ?? "";
    return row;
  });
  const choiceIds = def.questions.filter((q) => q.type === "choice").map((q) => q.id);
  const kFlags: string[] = [];
  for (const id of choiceIds) {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const v = String(row[id] ?? "");
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    for (const [value, count] of counts) {
      if (value && count < 5) kFlags.push(`${id} = ${value} has ${count} response(s), fewer than 5.`);
    }
  }
  for (let i = 0; i < choiceIds.length; i++) {
    for (let j = i + 1; j < choiceIds.length; j++) {
      const counts = new Map<string, number>();
      for (const row of rows) {
        const key = `${row[choiceIds[i]]} | ${row[choiceIds[j]]}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const [value, count] of counts) {
        if (count < 5) kFlags.push(`${choiceIds[i]} and ${choiceIds[j]}: “${value}” has ${count} response(s), fewer than 5.`);
      }
    }
  }
  return { accepted: rows.length, rejected, duplicatesDropped, rows, columns, kFlags };
}

export function rowsToCsv(columns: string[], rows: Array<Record<string, string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map((r) => columns.map((c) => esc(r[c] ?? "")).join(","))].join("\n");
}
