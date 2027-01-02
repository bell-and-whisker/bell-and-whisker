import { formatCompact } from "../format/number";

export interface FrequencyRow {
  value: string;
  frequency: number;
  relative: number;
  cumulative: number;
  cumulativeRelative: number;
}

function withoutTrailingBlanks(cells: Array<string | number | null | undefined>): Array<string | number | null | undefined> {
  let end = cells.length;
  while (end > 0 && (cells[end - 1] === null || cells[end - 1] === undefined || String(cells[end - 1]).trim() === "")) end -= 1;
  return cells.slice(0, end);
}

export function frequencyTable(
  cells: Array<string | number | null | undefined>,
  order: "value" | "worksheet" = "value",
): { rows: FrequencyRow[]; n: number; missing: number } {
  const counts = new Map<string, number>();
  const seen: string[] = [];
  let missing = 0;
  for (const c of withoutTrailingBlanks(cells)) {
    const raw = c === null || c === undefined ? "" : String(c).trim();
    if (raw === "") {
      missing += 1;
      continue;
    }
    if (!counts.has(raw)) {
      counts.set(raw, 0);
      seen.push(raw);
    }
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  const keys = order === "worksheet" ? seen : seen.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const n = keys.reduce((s, k) => s + (counts.get(k) ?? 0), 0);
  let cum = 0;
  const rows: FrequencyRow[] = keys.map((value) => {
    const frequency = counts.get(value) ?? 0;
    cum += frequency;
    return {
      value,
      frequency,
      relative: n === 0 ? 0 : frequency / n,
      cumulative: cum,
      cumulativeRelative: n === 0 ? 0 : cum / n,
    };
  });
  return { rows, n, missing };
}

function trimEdge(value: number): string {
  return formatCompact(value, 10);
}

export function groupedFrequencyTable(
  cells: Array<string | number | null | undefined>,
  start: number,
  width: number,
): { rows: FrequencyRow[]; n: number; missing: number } {
  if (!(width > 0) || !Number.isFinite(start)) throw new Error("Bin start and a positive bin width are required.");
  const values: number[] = [];
  let missing = 0;
  for (const cell of withoutTrailingBlanks(cells)) {
    const raw = cell === null || cell === undefined ? "" : String(cell).trim();
    if (raw === "") {
      missing += 1;
      continue;
    }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      missing += 1;
      continue;
    }
    values.push(value);
  }
  if (values.length === 0) return { rows: [], n: 0, missing };
  const bins: Array<{ start: number; end: number; count: number }> = [];
  let edge = start;
  const max = Math.max(...values);
  while (edge <= max && bins.length < 500) {
    bins.push({ start: edge, end: edge + width, count: 0 });
    edge += width;
  }
  for (const value of values) {
    if (value < start) {
      missing += 1;
      continue;
    }
    const index = Math.min(bins.length - 1, Math.floor((value - start) / width));
    const bin = bins[index];
    if (bin) bin.count += 1;
  }
  const n = bins.reduce((sum, bin) => sum + bin.count, 0);
  let cumulative = 0;
  const rows = bins.map((bin) => {
    cumulative += bin.count;
    return {
      value: `[${trimEdge(bin.start)} to ${trimEdge(bin.end)})`,
      frequency: bin.count,
      relative: n === 0 ? 0 : bin.count / n,
      cumulative,
      cumulativeRelative: n === 0 ? 0 : cumulative / n,
    };
  });
  return { rows, n, missing };
}

export function countsFromSummary(labels: string[], counts: string[], pareto = false): { labels: string[]; counts: number[] } {
  const pairs: Array<{ label: string; count: number }> = [];
  for (let i = 0; i < labels.length; i++) {
    const label = (labels[i] ?? "").trim();
    const count = Number(counts[i]);
    if (!label || !Number.isFinite(count) || count < 0) continue;
    pairs.push({ label, count });
  }
  if (pareto) pairs.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return { labels: pairs.map((pair) => pair.label), counts: pairs.map((pair) => pair.count) };
}

export type OtherRule =
  | { kind: "none" }
  | { kind: "below"; threshold: number }
  | { kind: "top"; count: number };

/** Keep the named categories and fold the rest into a final Other row. */
export function groupFrequencyOther(
  table: { rows: FrequencyRow[]; n: number; missing: number },
  rule: OtherRule,
): { rows: FrequencyRow[]; n: number; missing: number; grouped: number } {
  if (rule.kind === "none" || table.rows.length === 0) return { ...table, grouped: 0 };
  const ranked = table.rows.slice().sort((a, b) => b.frequency - a.frequency || a.value.localeCompare(b.value, undefined, { numeric: true }));
  const keep = new Set<string>();
  if (rule.kind === "below") {
    const threshold = rule.threshold;
    if (!(threshold > 0)) return { ...table, grouped: 0 };
    for (const row of table.rows) if (row.frequency >= threshold) keep.add(row.value);
  } else {
    const count = Math.floor(rule.count);
    if (!(count > 0)) return { ...table, grouped: 0 };
    for (const row of ranked.slice(0, count)) keep.add(row.value);
  }
  const kept = table.rows.filter((row) => keep.has(row.value) && row.value !== "Other");
  const folded = table.rows.filter((row) => !keep.has(row.value) || row.value === "Other");
  if (folded.length === 0) return { ...table, grouped: 0 };
  const frequency = folded.reduce((sum, row) => sum + row.frequency, 0);
  const rows = kept.map((row) => ({ ...row }));
  rows.push({
    value: "Other",
    frequency,
    relative: table.n === 0 ? 0 : frequency / table.n,
    cumulative: table.n,
    cumulativeRelative: table.n === 0 ? 0 : 1,
  });
  let cum = 0;
  for (const row of rows) {
    cum += row.frequency;
    row.cumulative = cum;
    row.cumulativeRelative = table.n === 0 ? 0 : cum / table.n;
    row.relative = table.n === 0 ? 0 : row.frequency / table.n;
  }
  return { rows, n: table.n, missing: table.missing, grouped: folded.length };
}

export interface ContingencyTable {
  rowLabels: string[];
  colLabels: string[];
  counts: number[][];
  rowTotals: number[];
  colTotals: number[];
  total: number;
  missing: number;
  expected: number[][];
  chiSquareContrib: number[][];
}

/** Build a contingency table from a row-label column and columns of counts. */
export function contingencyFromSummary(
  rowLabelsIn: Array<string | number | null | undefined>,
  colLabels: string[],
  countColumns: Array<Array<string | number | null | undefined>>,
): ContingencyTable {
  if (colLabels.length < 2 || countColumns.length !== colLabels.length) {
    throw new Error("A summary contingency table needs a row-label column and at least two count columns.");
  }
  const rowLabels: string[] = [];
  const counts: number[][] = [];
  let missing = 0;
  const n = rowLabelsIn.length;
  for (let i = 0; i < n; i++) {
    const label = rowLabelsIn[i] === null || rowLabelsIn[i] === undefined ? "" : String(rowLabelsIn[i]).trim();
    const values = countColumns.map((col) => Number(String(col[i] ?? "").trim()));
    if (!label || values.some((v) => !Number.isFinite(v) || v < 0)) {
      missing += 1;
      continue;
    }
    rowLabels.push(label);
    counts.push(values);
  }
  if (rowLabels.length < 2) throw new Error("A summary contingency table needs at least two rows of counts.");
  const rowTotals = counts.map((row) => row.reduce((s, v) => s + v, 0));
  const colTotals = colLabels.map((_, j) => counts.reduce((s, row) => s + row[j], 0));
  const total = rowTotals.reduce((s, v) => s + v, 0);
  const expected = counts.map((row, i) =>
    row.map((_, j) => (total === 0 ? 0 : (rowTotals[i] * colTotals[j]) / total)),
  );
  const chiSquareContrib = counts.map((row, i) =>
    row.map((obs, j) => {
      const e = expected[i][j];
      return e === 0 ? 0 : ((obs - e) * (obs - e)) / e;
    }),
  );
  return { rowLabels, colLabels: colLabels.slice(), counts, rowTotals, colTotals, total, missing, expected, chiSquareContrib };
}

export function contingencyTable(
  rowCells: Array<string | number | null | undefined>,
  colCells: Array<string | number | null | undefined>,
): ContingencyTable {
  const n = Math.min(rowCells.length, colCells.length);
  const rowIndex = new Map<string, number>();
  const colIndex = new Map<string, number>();
  const rowLabels: string[] = [];
  const colLabels: string[] = [];
  let missing = 0;
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const r = rowCells[i] === null || rowCells[i] === undefined ? "" : String(rowCells[i]).trim();
    const c = colCells[i] === null || colCells[i] === undefined ? "" : String(colCells[i]).trim();
    if (r === "" || c === "") {
      missing += 1;
      continue;
    }
    if (!rowIndex.has(r)) {
      rowIndex.set(r, rowLabels.length);
      rowLabels.push(r);
    }
    if (!colIndex.has(c)) {
      colIndex.set(c, colLabels.length);
      colLabels.push(c);
    }
    pairs.push([rowIndex.get(r)!, colIndex.get(c)!]);
  }
  rowLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  colLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  // Rebuild indices after sort
  const rMap = new Map(rowLabels.map((v, i) => [v, i]));
  const cMap = new Map(colLabels.map((v, i) => [v, i]));
  const counts = rowLabels.map(() => colLabels.map(() => 0));
  // Re-walk original pairs via labels
  const origRow = [...rowIndex.keys()];
  const origCol = [...colIndex.keys()];
  for (const [ri, ci] of pairs) {
    counts[rMap.get(origRow[ri])!][cMap.get(origCol[ci])!] += 1;
  }
  const rowTotals = counts.map((row) => row.reduce((s, v) => s + v, 0));
  const colTotals = colLabels.map((_, j) => counts.reduce((s, row) => s + row[j], 0));
  const total = rowTotals.reduce((s, v) => s + v, 0);
  const expected = counts.map((row, i) =>
    row.map((_, j) => (total === 0 ? 0 : (rowTotals[i] * colTotals[j]) / total)),
  );
  const chiSquareContrib = counts.map((row, i) =>
    row.map((obs, j) => {
      const e = expected[i][j];
      return e === 0 ? 0 : ((obs - e) * (obs - e)) / e;
    }),
  );
  return { rowLabels, colLabels, counts, rowTotals, colTotals, total, missing, expected, chiSquareContrib };
}
