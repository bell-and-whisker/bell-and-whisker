/**
 * Descriptive statistics with locked course defaults:
 * - sample variance / SD use the n − 1 denominator
 * - quartiles and percentiles use the textbook locator method
 *   L = (k/100) n; if L is an integer average the L-th and (L+1)-th
 *   ordered values, otherwise take the ceiling(L)-th value.
 */

import { formatDisplay } from "../format/number";

export interface NumericSample {
  values: number[];
  n: number;
  missing: number;
  ignoredText?: string[];
}

export interface SummaryMeasures {
  n: number;
  missing: number;
  mean: number;
  variance: number;
  sd: number;
  se: number;
  median: number;
  range: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
  iqr: number;
  sum: number;
  mode: number[] | "none" | "multiple";
  cv: number;
}

const MISSING_TOKENS = new Set(["", "na", "n/a", "nan", "null", "."]);

export function parseNumericCell(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  const t = raw.trim();
  if (MISSING_TOKENS.has(t.toLowerCase())) return null;
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function trimTrailingBlanks<T>(cells: T[], isBlank: (value: T) => boolean = (value) => value === null || value === undefined || String(value).trim() === ""): T[] {
  let end = cells.length;
  while (end > 0 && isBlank(cells[end - 1] as T)) end -= 1;
  return cells.slice(0, end);
}

export function collectNumeric(cells: Array<string | number | null | undefined>): NumericSample {
  const used = trimTrailingBlanks(cells);
  const values: number[] = [];
  const ignoredText: string[] = [];
  let missing = 0;
  for (const cell of used) {
    const n = parseNumericCell(cell);
    if (n === null) {
      missing += 1;
      const raw = cell === null || cell === undefined ? "" : String(cell).trim();
      if (raw && !MISSING_TOKENS.has(raw.toLowerCase()) && !ignoredText.includes(raw)) ignoredText.push(raw);
    } else values.push(n);
  }
  return { values, n: values.length, missing, ignoredText };
}

export function ignoredTextNote(sample: NumericSample): string | null {
  const ignored = sample.ignoredText ?? [];
  if (ignored.length === 0) return null;
  const examples = ignored.slice(0, 3).map((value) => `'${value}'`).join(", ");
  const count = ignored.length;
  return `Ignored ${count} non-numeric ${count === 1 ? "entry" : "entries"} (e.g., ${examples}).`;
}

/** Welford / compensated two-pass mean and sample variance. */
export function meanAndVariance(values: number[]): { mean: number; variance: number; sum: number } {
  const n = values.length;
  if (n === 0) return { mean: NaN, variance: NaN, sum: 0 };
  // Shift by the first observation so large nearly-equal values
  // (NIST NumAcc3 / NumAcc4) do not lose the sample SD to cancellation.
  const shift = values[0];
  let meanShift = 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += values[i];
    meanShift += (values[i] - shift - meanShift) / (i + 1);
  }
  const mean = shift + meanShift;
  if (n === 1) return { mean, variance: NaN, sum };
  let ss = 0;
  let c = 0; // Kahan compensation
  for (let i = 0; i < n; i++) {
    const d = values[i] - shift - meanShift;
    const y = d * d - c;
    const t = ss + y;
    c = t - ss - y;
    ss = t;
  }
  return { mean, variance: ss / (n - 1), sum };
}

export function sortedCopy(values: number[]): number[] {
  return values.slice().sort((a, b) => a - b);
}

/**
 * Textbook locator percentile. `p` is a proportion in [0, 1]
 * (0.25 for Q1, 0.5 for the median, 0.8 for the 80th percentile).
 */
export function locatorPercentile(sorted: number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  if (p <= 0) return sorted[0];
  if (p >= 1) return sorted[n - 1];
  const L = p * n;
  const nearest = Math.round(L);
  if (Math.abs(L - nearest) < 1e-10) {
    const k = nearest; // 1-based
    if (k <= 0) return sorted[0];
    if (k >= n) return sorted[n - 1];
    return 0.5 * (sorted[k - 1] + sorted[k]);
  }
  const idx = Math.ceil(L); // 1-based
  return sorted[Math.min(n, Math.max(1, idx)) - 1];
}

export function modes(values: number[]): number[] | "none" | "multiple" {
  if (values.length === 0) return "none";
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = 0;
  for (const c of counts.values()) if (c > best) best = c;
  if (best <= 1) return "none";
  const winners: number[] = [];
  for (const [v, c] of counts) if (c === best) winners.push(v);
  winners.sort((a, b) => a - b);
  if (winners.length > 1) return "multiple";
  return winners;
}

export function summaryMeasures(sample: NumericSample): SummaryMeasures {
  const { values, n, missing } = sample;
  if (n === 0) {
    return {
      n, missing, mean: NaN, variance: NaN, sd: NaN, se: NaN, median: NaN,
      range: NaN, min: NaN, max: NaN, q1: NaN, q3: NaN, iqr: NaN, sum: 0, mode: "none", cv: NaN,
    };
  }
  const { mean, variance, sum } = meanAndVariance(values);
  const sd = n >= 2 ? Math.sqrt(variance) : NaN;
  const se = n >= 2 ? sd / Math.sqrt(n) : NaN;
  const sorted = sortedCopy(values);
  const min = sorted[0];
  const max = sorted[n - 1];
  const q1 = locatorPercentile(sorted, 0.25);
  const median = locatorPercentile(sorted, 0.5);
  const q3 = locatorPercentile(sorted, 0.75);
  return {
    n,
    missing,
    mean,
    variance,
    sd,
    se,
    median,
    range: max - min,
    min,
    max,
    q1,
    q3,
    iqr: q3 - q1,
    sum,
    mode: modes(values),
    cv: n >= 2 && mean !== 0 ? (sd / Math.abs(mean)) * 100 : NaN,
  };
}

export function fiveNumberSummary(sample: NumericSample): {
  min: number; q1: number; median: number; q3: number; max: number; n: number; missing: number;
} {
  const s = summaryMeasures(sample);
  return { min: s.min, q1: s.q1, median: s.median, q3: s.q3, max: s.max, n: s.n, missing: s.missing };
}

export interface BoxplotStats {
  n: number;
  missing: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  whiskerLow: number;
  whiskerHigh: number;
  outliers: number[];
}

export function boxplotStats(sample: NumericSample, useFences = true): BoxplotStats {
  const s = summaryMeasures(sample);
  const sorted = sortedCopy(sample.values);
  let whiskerLow = s.min;
  let whiskerHigh = s.max;
  const outliers: number[] = [];
  if (useFences && sample.n > 0) {
    const lo = s.q1 - 1.5 * s.iqr;
    const hi = s.q3 + 1.5 * s.iqr;
    whiskerLow = Infinity;
    whiskerHigh = -Infinity;
    for (const v of sorted) {
      if (v < lo || v > hi) outliers.push(v);
      else {
        if (v < whiskerLow) whiskerLow = v;
        if (v > whiskerHigh) whiskerHigh = v;
      }
    }
    if (!Number.isFinite(whiskerLow)) whiskerLow = s.min;
    if (!Number.isFinite(whiskerHigh)) whiskerHigh = s.max;
  }
  return {
    n: s.n,
    missing: s.missing,
    min: s.min,
    q1: s.q1,
    median: s.median,
    q3: s.q3,
    max: s.max,
    iqr: s.iqr,
    whiskerLow,
    whiskerHigh,
    outliers,
  };
}

export interface HistogramBin {
  start: number;
  end: number;
  count: number;
  relative: number;
  label: string;
}

export function histogramBins(
  values: number[],
  start?: number,
  width?: number,
): HistogramBin[] {
  if (values.length === 0) return [];
  const sorted = sortedCopy(values);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  let binStart = start;
  let binWidth = width;
  if (binWidth === undefined || !(binWidth > 0)) {
    binWidth = niceHistogramDefaults(values).width;
  }
  if (binStart === undefined) {
    // Non-negative measurements that begin near zero use a textbook start of 0
    // (for example 5-minute ride durations). Otherwise start on a bin boundary
    // at or below the minimum.
    binStart = min >= 0 && min <= binWidth ? 0 : Math.floor(min / binWidth) * binWidth;
  }
  const bins: HistogramBin[] = [];
  let edge = binStart;
  // Guard against infinite loops on pathological widths.
  const maxBins = 500;
  while (edge <= max && bins.length < maxBins) {
    const end = edge + binWidth;
    bins.push({
      start: edge,
      end,
      count: 0,
      relative: 0,
      label: `[${formatEdge(edge)} to ${formatEdge(end)})`,
    });
    edge = end;
  }
  if (bins.length === 0) {
    bins.push({
      start: binStart,
      end: binStart + binWidth,
      count: 0,
      relative: 0,
      label: `[${formatEdge(binStart)} to ${formatEdge(binStart + binWidth)})`,
    });
  }
  // Left-inclusive, right-exclusive, except the last bin which includes the max.
  for (const v of values) {
    let i = Math.floor((v - binStart) / binWidth);
    if (i < 0) i = 0;
    if (i >= bins.length) i = bins.length - 1;
    bins[i].count += 1;
  }
  const n = values.length;
  for (const b of bins) b.relative = n === 0 ? 0 : b.count / n;
  return bins;
}

export type HistogramScale = "frequency" | "relative" | "density";

/** Bar height for a histogram scale. Density is relative frequency divided by bin width. */
export function histogramBarValue(bin: HistogramBin, scale: HistogramScale): number {
  if (scale === "relative") return bin.relative;
  if (scale === "density") {
    const width = bin.end - bin.start;
    return width > 0 ? bin.relative / width : 0;
  }
  return bin.count;
}

export function formatEdge(x: number): string {
  if (!Number.isFinite(x)) return "—";
  if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x));
  const rounded = Number(formatDisplay(x, 2));
  return String(rounded);
}

/** Default histogram start and width using 1-2-5 nice numbers. */
export function niceHistogramDefaults(values: number[]): { start: number; width: number } {
  if (values.length === 0) return { start: 0, width: 1 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1e-9);
  const raw = span / 8;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const width = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = min >= 0 && min <= width ? 0 : Math.floor(min / width) * width;
  return { start, width };
}
