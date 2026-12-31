import { qnorm } from "./distributions";
import { collectNumeric, meanAndVariance, summaryMeasures, type NumericSample, type SummaryMeasures } from "./descriptive";

export interface StemLeafRow {
  stem: string;
  leaves: string;
  count: number;
}

/**
 * Stem-and-leaf for a numeric sample.
 * The leaf is the last displayed digit. The unit is chosen so typical
 * course data (integers, or one decimal) stays readable.
 */
export function stemAndLeaf(values: number[]): { rows: StemLeafRow[]; unit: number; note: string } {
  const xs = values.filter((v) => Number.isFinite(v)).slice().sort((a, b) => a - b);
  if (xs.length === 0) return { rows: [], unit: 1, note: "No numeric values." };
  const maxAbs = Math.max(...xs.map((v) => Math.abs(v)));
  let unit = 1;
  if (maxAbs > 0 && maxAbs < 1) unit = 0.01;
  else if (!xs.every((v) => Number.isInteger(v))) unit = 0.1;
  const scaled = xs.map((v) => Math.round(v / unit));
  const groups = new Map<number, number[]>();
  for (const s of scaled) {
    const stem = Math.trunc(s / 10);
    const leaf = Math.abs(s % 10);
    const list = groups.get(stem) ?? [];
    list.push(leaf);
    groups.set(stem, list);
  }
  const stems = [...groups.keys()].sort((a, b) => a - b);
  const rows = stems.map((stem) => {
    const leaves = (groups.get(stem) ?? []).sort((a, b) => a - b);
    return { stem: String(stem), leaves: leaves.join(" "), count: leaves.length };
  });
  const note = unit === 1
    ? "Each leaf is the ones digit. Stem 4 and leaf 2 means 42."
    : `Each leaf is in units of ${unit}. Stem 4 and leaf 2 means ${4 * 10 * unit + 2 * unit}.`;
  return { rows, unit, note };
}

export interface QQPoint {
  order: number;
  theoretical: number;
  sample: number;
}

/** Normal probability plot using plotting positions (i − 0.5) / n. */
export function normalQQ(values: number[]): QQPoint[] {
  const xs = values.filter((v) => Number.isFinite(v)).slice().sort((a, b) => a - b);
  const n = xs.length;
  return xs.map((sample, i) => ({
    order: i + 1,
    theoretical: qnorm((i + 0.5) / n),
    sample,
  }));
}

export interface GroupSummary {
  group: string;
  summary: SummaryMeasures;
}

export function groupedSummary(
  valueCells: Array<string | number | null | undefined>,
  groupCells: Array<string | number | null | undefined>,
): { groups: GroupSummary[]; missing: number } {
  const n = Math.min(valueCells.length, groupCells.length);
  const buckets = new Map<string, Array<string | number | null | undefined>>();
  let missing = 0;
  for (let i = 0; i < n; i++) {
    const g = groupCells[i] === null || groupCells[i] === undefined ? "" : String(groupCells[i]).trim();
    const raw = valueCells[i];
    const blank = raw === null || raw === undefined || String(raw).trim() === "";
    if (g === "" || blank) {
      missing += 1;
      continue;
    }
    const list = buckets.get(g) ?? [];
    list.push(raw);
    buckets.set(g, list);
  }
  const groups = [...buckets.keys()]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((group) => ({ group, summary: summaryMeasures(collectNumeric(buckets.get(group) ?? [])) }));
  return { groups, missing };
}

export function groupedValues(
  valueCells: Array<string | number | null | undefined>,
  groupCells: Array<string | number | null | undefined>,
): Array<{ group: string; values: number[] }> {
  const n = Math.min(valueCells.length, groupCells.length);
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const g = groupCells[i] === null || groupCells[i] === undefined ? "" : String(groupCells[i]).trim();
    const sample = collectNumeric([valueCells[i]]);
    if (g === "" || sample.n === 0) continue;
    const list = buckets.get(g) ?? [];
    list.push(sample.values[0]);
    buckets.set(g, list);
  }
  return [...buckets.keys()]
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((group) => ({ group, values: buckets.get(group) ?? [] }));
}

export function twoWayCounts(
  rowCells: Array<string | number | null | undefined>,
  colCells: Array<string | number | null | undefined>,
): { rowLabels: string[]; colLabels: string[]; counts: number[][] } {
  const rows = new Map<string, number>();
  const cols = new Map<string, number>();
  const rowLabels: string[] = [];
  const colLabels: string[] = [];
  const pairs: Array<[string, string]> = [];
  const n = Math.min(rowCells.length, colCells.length);
  for (let i = 0; i < n; i++) {
    const r = rowCells[i] == null ? "" : String(rowCells[i]).trim();
    const c = colCells[i] == null ? "" : String(colCells[i]).trim();
    if (!r || !c) continue;
    if (!rows.has(r)) {
      rows.set(r, rowLabels.length);
      rowLabels.push(r);
    }
    if (!cols.has(c)) {
      cols.set(c, colLabels.length);
      colLabels.push(c);
    }
    pairs.push([r, c]);
  }
  rowLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  colLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const counts = rowLabels.map(() => colLabels.map(() => 0));
  const ri = new Map(rowLabels.map((v, i) => [v, i]));
  const ci = new Map(colLabels.map((v, i) => [v, i]));
  for (const [r, c] of pairs) counts[ri.get(r)!][ci.get(c)!] += 1;
  return { rowLabels, colLabels, counts };
}

export function columnMeanSd(sample: NumericSample): { mean: number; sd: number } {
  const mv = meanAndVariance(sample.values);
  return { mean: mv.mean, sd: Math.sqrt(mv.variance) };
}
