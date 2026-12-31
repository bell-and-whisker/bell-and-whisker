import { pchisqUpper, pf, pnorm, pt, qnorm, qt } from "./distributions";
import { collectNumeric, meanAndVariance, parseNumericCell } from "./descriptive";
import { contingencyTable } from "./frequency";

export type Alternative = "two" | "less" | "greater";

export interface TestResult {
  statistic: number;
  df?: number;
  pValue: number;
  estimate: number;
  se: number;
  n: number;
  missing?: number;
  alternative: Alternative;
  method: string;
}

export interface IntervalResult {
  estimate: number;
  se: number;
  level: number;
  lower: number;
  upper: number;
  df?: number;
  n: number;
  missing?: number;
  method: string;
}

function zP(z: number, alternative: Alternative): number {
  if (alternative === "less") return pnorm(z);
  if (alternative === "greater") return 1 - pnorm(z);
  return 2 * (1 - pnorm(Math.abs(z)));
}

function tP(t: number, df: number, alternative: Alternative): number {
  if (alternative === "less") return pt(t, df);
  if (alternative === "greater") return 1 - pt(t, df);
  return 2 * (1 - pt(Math.abs(t), df));
}

/* ---------- One proportion ---------- */

export function oneProportionTest(
  successes: number,
  n: number,
  p0: number,
  alternative: Alternative = "two",
): TestResult {
  const phat = successes / n;
  const se = Math.sqrt((p0 * (1 - p0)) / n);
  const z = (phat - p0) / se;
  return {
    statistic: z,
    pValue: zP(z, alternative),
    estimate: phat,
    se,
    n,
    alternative,
    method: "One-proportion z test (null SE uses p0)",
  };
}

export function oneProportionInterval(
  successes: number,
  n: number,
  level = 0.95,
): IntervalResult {
  const phat = successes / n;
  const se = Math.sqrt((phat * (1 - phat)) / n);
  const z = qnorm(1 - (1 - level) / 2);
  return {
    estimate: phat,
    se,
    level,
    lower: phat - z * se,
    upper: phat + z * se,
    n,
    method: "Wald interval (SE uses p-hat)",
  };
}

/* ---------- Two proportions ---------- */

export function twoProportionTest(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  alternative: Alternative = "two",
  delta0 = 0,
): TestResult {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const diff = p1 - p2;
  const pooled = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  const z = (diff - delta0) / se;
  return {
    statistic: z,
    pValue: zP(z, alternative),
    estimate: diff,
    se,
    n: n1 + n2,
    alternative,
    method: "Two-proportion z test (pooled SE)",
  };
}

export function twoProportionInterval(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  level = 0.95,
): IntervalResult {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const diff = p1 - p2;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const z = qnorm(1 - (1 - level) / 2);
  return {
    estimate: diff,
    se,
    level,
    lower: diff - z * se,
    upper: diff + z * se,
    n: n1 + n2,
    method: "Two-proportion interval (unpooled SE)",
  };
}

/* ---------- One mean t ---------- */

export function oneMeanTest(
  cells: Array<string | number | null | undefined>,
  mu0: number,
  alternative: Alternative = "two",
): TestResult {
  const sample = collectNumeric(cells);
  const { mean, variance } = meanAndVariance(sample.values);
  const n = sample.n;
  const sd = Math.sqrt(variance);
  const se = sd / Math.sqrt(n);
  const df = n - 1;
  const t = (mean - mu0) / se;
  return {
    statistic: t,
    df,
    pValue: tP(t, df, alternative),
    estimate: mean,
    se,
    n,
    missing: sample.missing,
    alternative,
    method: "One-sample t test",
  };
}

export function oneMeanInterval(
  cells: Array<string | number | null | undefined>,
  level = 0.95,
): IntervalResult {
  const sample = collectNumeric(cells);
  const { mean, variance } = meanAndVariance(sample.values);
  const n = sample.n;
  const se = Math.sqrt(variance) / Math.sqrt(n);
  const df = n - 1;
  const tcrit = qt(1 - (1 - level) / 2, df);
  return {
    estimate: mean,
    se,
    level,
    lower: mean - tcrit * se,
    upper: mean + tcrit * se,
    df,
    n,
    missing: sample.missing,
    method: "One-sample t interval",
  };
}

/* ---------- Two means ---------- */

export function twoMeanTest(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  alternative: Alternative = "two",
  pooled = false,
  delta0 = 0,
): TestResult {
  const a = collectNumeric(aCells);
  const b = collectNumeric(bCells);
  const ma = meanAndVariance(a.values);
  const mb = meanAndVariance(b.values);
  const n1 = a.n;
  const n2 = b.n;
  const diff = ma.mean - mb.mean;
  let se: number;
  let df: number;
  let method: string;
  if (pooled) {
    const sp2 = ((n1 - 1) * ma.variance + (n2 - 1) * mb.variance) / (n1 + n2 - 2);
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
    method = "Two-sample t test (pooled variance)";
  } else {
    const v1 = ma.variance / n1;
    const v2 = mb.variance / n2;
    se = Math.sqrt(v1 + v2);
    df = ((v1 + v2) * (v1 + v2)) / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
    method = "Two-sample t test (Welch)";
  }
  const t = (diff - delta0) / se;
  return {
    statistic: t,
    df,
    pValue: tP(t, df, alternative),
    estimate: diff,
    se,
    n: n1 + n2,
    missing: a.missing + b.missing,
    alternative,
    method,
  };
}

export function twoMeanInterval(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  level = 0.95,
  pooled = false,
): IntervalResult {
  const a = collectNumeric(aCells);
  const b = collectNumeric(bCells);
  const ma = meanAndVariance(a.values);
  const mb = meanAndVariance(b.values);
  const n1 = a.n;
  const n2 = b.n;
  const diff = ma.mean - mb.mean;
  let se: number;
  let df: number;
  let method: string;
  if (pooled) {
    const sp2 = ((n1 - 1) * ma.variance + (n2 - 1) * mb.variance) / (n1 + n2 - 2);
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
    method = "Two-sample t interval (pooled variance)";
  } else {
    const v1 = ma.variance / n1;
    const v2 = mb.variance / n2;
    se = Math.sqrt(v1 + v2);
    df = ((v1 + v2) * (v1 + v2)) / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
    method = "Two-sample t interval (Welch)";
  }
  const tcrit = qt(1 - (1 - level) / 2, df);
  return {
    estimate: diff,
    se,
    level,
    lower: diff - tcrit * se,
    upper: diff + tcrit * se,
    df,
    n: n1 + n2,
    missing: a.missing + b.missing,
    method,
  };
}

/* ---------- Paired t ---------- */

export interface PairedDiffs {
  diffs: number[];
  nPairs: number;
  dropped: number;
}

export function pairedDifferences(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
): PairedDiffs {
  const n = Math.min(aCells.length, bCells.length);
  const diffs: number[] = [];
  let dropped = 0;
  for (let i = 0; i < n; i++) {
    const a = parseNumericCell(aCells[i]);
    const b = parseNumericCell(bCells[i]);
    if (a === null || b === null) dropped += 1;
    else diffs.push(a - b);
  }
  return { diffs, nPairs: diffs.length, dropped };
}

export function pairedTest(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  mu0 = 0,
  alternative: Alternative = "two",
): TestResult & { nPairs: number; dropped: number } {
  const p = pairedDifferences(aCells, bCells);
  const { mean, variance } = meanAndVariance(p.diffs);
  const se = Math.sqrt(variance) / Math.sqrt(p.nPairs);
  const df = p.nPairs - 1;
  const t = (mean - mu0) / se;
  return {
    statistic: t,
    df,
    pValue: tP(t, df, alternative),
    estimate: mean,
    se,
    n: p.nPairs,
    nPairs: p.nPairs,
    dropped: p.dropped,
    alternative,
    method: "Paired t test (difference = sample 1 − sample 2)",
  };
}

export function pairedInterval(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  level = 0.95,
): IntervalResult & { nPairs: number; dropped: number } {
  const p = pairedDifferences(aCells, bCells);
  const { mean, variance } = meanAndVariance(p.diffs);
  const se = Math.sqrt(variance) / Math.sqrt(p.nPairs);
  const df = p.nPairs - 1;
  const tcrit = qt(1 - (1 - level) / 2, df);
  return {
    estimate: mean,
    se,
    level,
    lower: mean - tcrit * se,
    upper: mean + tcrit * se,
    df,
    n: p.nPairs,
    nPairs: p.nPairs,
    dropped: p.dropped,
    method: "Paired t interval",
  };
}

/* ---------- Chi-square ---------- */

export interface ChiSquareResult {
  statistic: number;
  df: number;
  pValue: number;
  n: number;
  expected: number[];
  warning?: string;
  method: string;
}

export function chiSquareGof(
  observed: number[],
  expected?: number[],
): ChiSquareResult {
  const k = observed.length;
  const n = observed.reduce((s, v) => s + v, 0);
  let exp: number[];
  if (!expected || expected.length === 0) {
    exp = observed.map(() => n / k);
  } else {
    const eSum = expected.reduce((s, v) => s + v, 0);
    // Rescale expected counts or proportions to the observed total.
    exp = expected.map((e) => (eSum === 0 ? 0 : (e / eSum) * n));
  }
  let stat = 0;
  let small = false;
  for (let i = 0; i < k; i++) {
    if (exp[i] < 5) small = true;
    if (exp[i] > 0) stat += ((observed[i] - exp[i]) ** 2) / exp[i];
  }
  const df = k - 1;
  return {
    statistic: stat,
    df,
    pValue: pchisqUpper(stat, df),
    n,
    expected: exp,
    warning: small ? "At least one expected count is less than 5." : undefined,
    method: "Chi-square goodness-of-fit (no continuity correction)",
  };
}

export function chiSquareIndependence(
  rowCells: Array<string | number | null | undefined>,
  colCells: Array<string | number | null | undefined>,
): ChiSquareResult & { table: ReturnType<typeof contingencyTable> } {
  const table = contingencyTable(rowCells, colCells);
  let stat = 0;
  let small = false;
  for (let i = 0; i < table.counts.length; i++) {
    for (let j = 0; j < table.counts[i].length; j++) {
      stat += table.chiSquareContrib[i][j];
      if (table.expected[i][j] < 5) small = true;
    }
  }
  const df = (table.rowLabels.length - 1) * (table.colLabels.length - 1);
  return {
    statistic: stat,
    df,
    pValue: df > 0 ? pchisqUpper(stat, df) : NaN,
    n: table.total,
    expected: table.expected.flat(),
    warning: small ? "At least one expected count is less than 5." : undefined,
    method: "Chi-square test of independence (no continuity correction)",
    table,
  };
}

/* ---------- One-way ANOVA ---------- */

export interface AnovaGroup {
  name: string;
  n: number;
  mean: number;
  sd: number;
  se: number;
}

export interface AnovaResult {
  groups: AnovaGroup[];
  dfBetween: number;
  dfWithin: number;
  dfTotal: number;
  ssBetween: number;
  ssWithin: number;
  ssTotal: number;
  msBetween: number;
  msWithin: number;
  f: number;
  pValue: number;
  method: string;
}

export function oneWayAnova(
  groups: Array<{ name: string; cells: Array<string | number | null | undefined> }>,
): AnovaResult {
  const parsed = groups.map((g) => {
    const sample = collectNumeric(g.cells);
    const mv = meanAndVariance(sample.values);
    const sd = sample.n >= 2 ? Math.sqrt(mv.variance) : NaN;
    return {
      name: g.name,
      values: sample.values,
      n: sample.n,
      mean: mv.mean,
      sd,
      se: sample.n >= 2 ? sd / Math.sqrt(sample.n) : NaN,
    };
  }).filter((g) => g.n > 0);

  const k = parsed.length;
  const N = parsed.reduce((s, g) => s + g.n, 0);
  const grand = parsed.reduce((s, g) => s + g.mean * g.n, 0) / N;
  let ssBetween = 0;
  let ssWithin = 0;
  for (const g of parsed) {
    ssBetween += g.n * (g.mean - grand) ** 2;
    for (const v of g.values) ssWithin += (v - g.mean) ** 2;
  }
  const dfBetween = k - 1;
  const dfWithin = N - k;
  const dfTotal = N - 1;
  const msBetween = dfBetween > 0 ? ssBetween / dfBetween : NaN;
  const msWithin = dfWithin > 0 ? ssWithin / dfWithin : NaN;
  const f = msWithin === 0 ? Infinity : msBetween / msWithin;
  const pValue = dfBetween > 0 && dfWithin > 0 ? (Number.isFinite(f) ? 1 - pf(f, dfBetween, dfWithin) : 0) : NaN;
  return {
    groups: parsed.map(({ name, n, mean, sd, se }) => ({ name, n, mean, sd, se })),
    dfBetween,
    dfWithin,
    dfTotal,
    ssBetween,
    ssWithin,
    ssTotal: ssBetween + ssWithin,
    msBetween,
    msWithin,
    f,
    pValue,
    method: "One-way ANOVA",
  };
}
