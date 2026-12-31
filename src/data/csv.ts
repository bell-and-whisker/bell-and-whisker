export interface ParsedTable {
  columns: string[];
  rows: string[][];
  delimiter: string;
  headerDetected: boolean;
}

export class CsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvError";
  }
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function detectDelimiter(text: string): string {
  const sample = stripBom(text).split(/\r?\n/).slice(0, 8).join("\n");
  const candidates = [",", "\t", ";", "|"];
  let best = ",";
  let bestScore = -1;
  for (const d of candidates) {
    const lines = sample.split(/\n/).filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    const counts = lines.map((l) => splitLine(l, d).length);
    const first = counts[0];
    if (first < 2) continue;
    const consistent = counts.every((c) => c === first);
    const score = (consistent ? 1000 : 0) + first;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

function splitLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/** Parse CSV/TSV text, including quoted commas and CRLF. */
export function parseDelimited(text: string, delimiter?: string): string[][] {
  const src = stripBom(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const delim = delimiter ?? detectDelimiter(src);
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cur);
      cur = "";
    } else if (ch === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (inQuotes) throw new CsvError("A quoted field is missing its closing quote.");
  if (cur !== "" || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  // Drop a single trailing empty line.
  if (rows.length && rows[rows.length - 1].every((c) => c === "")) rows.pop();
  return rows;
}

function looksLikeHeader(row: string[]): boolean {
  if (row.length === 0) return false;
  const numeric = row.filter((c) => c.trim() !== "" && Number.isFinite(Number(c.trim()))).length;
  return numeric < row.length / 2;
}

export function tableFromText(
  text: string,
  opts: { header?: boolean | "auto"; delimiter?: string } = {},
): ParsedTable {
  if (!text || !text.trim()) throw new CsvError("The file is empty.");
  const delimiter = opts.delimiter ?? detectDelimiter(text);
  const raw = parseDelimited(text, delimiter);
  if (raw.length === 0) throw new CsvError("No rows were found.");
  const width = Math.max(...raw.map((r) => r.length));
  if (width === 0) throw new CsvError("No columns were found.");
  const padded = raw.map((r) => {
    const copy = r.slice();
    while (copy.length < width) copy.push("");
    return copy;
  });
  const headerMode = opts.header ?? "auto";
  const headerDetected = headerMode === "auto" ? looksLikeHeader(padded[0]) : headerMode;
  let columns: string[];
  let rows: string[][];
  if (headerDetected) {
    columns = padded[0].map((c, i) => (c.trim() === "" ? `Column ${i + 1}` : c.trim()));
    rows = padded.slice(1);
  } else {
    columns = Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
    rows = padded;
  }
  // Unique column names
  const seen = new Map<string, number>();
  columns = columns.map((name) => {
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n === 0 ? name : `${name} (${n + 1})`;
  });
  return { columns, rows, delimiter, headerDetected };
}

export function tableToCsv(columns: string[], rows: string[][]): string {
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [columns.map(esc).join(","), ...rows.map((r) => columns.map((_, i) => esc(r[i] ?? "")).join(","))].join("\n") + "\n";
}

export function tableToTsv(columns: string[], rows: string[][]): string {
  return [columns.join("\t"), ...rows.map((r) => columns.map((_, i) => r[i] ?? "").join("\t"))].join("\n");
}
