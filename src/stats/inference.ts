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
  if (!Number.isInteger(n) || !Number.isInteger(successes) || n < 1 || successes < 0 || successes > n) {
    throw new Error("Successes and n must be whole numbers with 0 ≤ x ≤ n and n at least 1.");
  }
  if (!(p0 > 0 && p0 < 1)) {
    throw new Error("The null proportion p0 must be strictly between 0 and 1. A z test cannot use p0 = 0 or p0 = 1.");
  }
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
  if (!Number.isInteger(n) || !Number.isInteger(successes) || n < 1 || successes < 0 || successes > n) {
    throw new Error("Successes and n must be whole numbers with 0 ≤ x ≤ n and n at least 1.");
  }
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
    method: phat === 0 || phat === 1
      ? "Wald interval (SE uses p-hat). The sample proportion is 0 or 1, so the Wald standard error is 0 and the interval collapses. Use a method that allows 0 successes or 0 failures, such as Agresti–Coull, before interpreting this interval."
      : "Wald interval (SE uses p-hat)",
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
  if (![x1, n1, x2, n2].every((value) => Number.isInteger(value)) || n1 < 1 || n2 < 1 || x1 < 0 || x2 < 0 || x1 > n1 || x2 > n2) {
    throw new Error("Successes and sample sizes must be whole numbers with 0 ≤ x ≤ n and n at least 1.");
  }
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const diff = p1 - p2;
  const pooled = (x1 + x2) / (n1 + n2);
  if (pooled === 0 || pooled === 1) {
    throw new Error("The pooled sample proportion is 0 or 1, so the two-proportion z standard error is 0. The test needs at least one success and one failure across the two samples.");
  }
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
  if (n < 2) throw new Error("A one-sample t test needs at least 2 numeric values.");
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) throw new Error("Every value is the same, so the sample SD is 0 and the t statistic is undefined. Enter data with some variation.");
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
  if (n < 2) throw new Error("A one-sample t interval needs at least 2 numeric values.");
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) throw new Error("Every value is the same, so the sample SD is 0 and the t interval is undefined. Enter data with some variation.");
  const se = sd / Math.sqrt(n);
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
  if (n1 < 2 || n2 < 2) throw new Error("A two-sample t test needs at least 2 numeric values in each sample.");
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
  if (!(se > 0) || !Number.isFinite(df)) {
    throw new Error("Both samples have zero variance, so the two-sample t statistic is undefined. Enter data with some variation.");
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
  if (n1 < 2 || n2 < 2) throw new Error("A two-sample t interval needs at least 2 numeric values in each sample.");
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
  if (!(se > 0) || !Number.isFinite(df)) {
    throw new Error("Both samples have zero variance, so the two-sample t interval is undefined. Enter data with some variation.");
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
  if (p.nPairs < 2) throw new Error("A paired t test needs at least 2 complete pairs.");
  const { mean, variance } = meanAndVariance(p.diffs);
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) throw new Error("Every paired difference is the same, so the SD of the differences is 0 and the t statistic is undefined.");
  const se = sd / Math.sqrt(p.nPairs);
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
  if (p.nPairs < 2) throw new Error("A paired t interval needs at least 2 complete pairs.");
  const { mean, variance } = meanAndVariance(p.diffs);
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) throw new Error("Every paired difference is the same, so the SD of the differences is 0 and the t interval is undefined.");
  const se = sd / Math.sqrt(p.nPairs);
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
  if (k < 2) throw new Error("A goodness-of-fit test needs at least 2 categories.");
  const n = observed.reduce((s, v) => s + v, 0);
  if (!(n > 0)) throw new Error("A goodness-of-fit test needs a positive total count.");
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
    warning: small ? "At least one expected count is less than 5. The chi-square approximation may be unreliable; textbooks usually require every expected count to be at least 5." : undefined,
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
  if (!(df > 0)) {
    throw new Error("A chi-square test of independence needs at least 2 rows and 2 columns. One row or one column leaves 0 degrees of freedom.");
  }
  return {
    statistic: stat,
    df,
    pValue: pchisqUpper(stat, df),
    n: table.total,
    expected: table.expected.flat(),
    warning: small ? "At least one expected count is less than 5. The chi-square approximation may be unreliable; textbooks usually require every expected count to be at least 5." : undefined,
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
  if (k < 2) throw new Error("One-way ANOVA needs at least 2 groups with numeric values.");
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
  if (!(dfWithin > 0)) throw new Error("One-way ANOVA needs more observations than groups so the within-group degrees of freedom are at least 1.");
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  if (!(msWithin > 0)) {
    throw new Error("Every group has zero variance, so the ANOVA F statistic is undefined. Enter data with some variation inside the groups.");
  }
  const f = msBetween / msWithin;
  const pValue = 1 - pf(f, dfBetween, dfWithin);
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

/* ---------- z tests with a known population SD ---------- */

export function oneMeanZTest(
  cells: Array<string | number | null | undefined>,
  mu0: number,
  sigma: number,
  alternative: Alternative = "two",
): TestResult {
  if (!(sigma > 0)) throw new Error("The known population SD σ must be greater than 0.");
  const sample = collectNumeric(cells);
  if (sample.n < 1) throw new Error("A one-sample z test needs at least 1 numeric value.");
  const { mean } = meanAndVariance(sample.values);
  const se = sigma / Math.sqrt(sample.n);
  const z = (mean - mu0) / se;
  return {
    statistic: z,
    pValue: zP(z, alternative),
    estimate: mean,
    se,
    n: sample.n,
    missing: sample.missing,
    alternative,
    method: "One-sample z test (known σ)",
  };
}

export function oneMeanZInterval(
  cells: Array<string | number | null | undefined>,
  sigma: number,
  level = 0.95,
): IntervalResult {
  if (!(sigma > 0)) throw new Error("The known population SD σ must be greater than 0.");
  const sample = collectNumeric(cells);
  if (sample.n < 1) throw new Error("A one-sample z interval needs at least 1 numeric value.");
  const { mean } = meanAndVariance(sample.values);
  const se = sigma / Math.sqrt(sample.n);
  const z = qnorm(1 - (1 - level) / 2);
  return {
    estimate: mean,
    se,
    level,
    lower: mean - z * se,
    upper: mean + z * se,
    n: sample.n,
    missing: sample.missing,
    method: "One-sample z interval (known σ)",
  };
}

export function twoMeanZTest(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  sigma1: number,
  sigma2: number,
  alternative: Alternative = "two",
  delta0 = 0,
): TestResult {
  if (!(sigma1 > 0 && sigma2 > 0)) throw new Error("Both known population SDs must be greater than 0.");
  const a = collectNumeric(aCells);
  const b = collectNumeric(bCells);
  if (a.n < 1 || b.n < 1) throw new Error("A two-sample z test needs at least 1 numeric value in each sample.");
  const ma = meanAndVariance(a.values);
  const mb = meanAndVariance(b.values);
  const diff = ma.mean - mb.mean;
  const se = Math.sqrt((sigma1 * sigma1) / a.n + (sigma2 * sigma2) / b.n);
  const z = (diff - delta0) / se;
  return {
    statistic: z,
    pValue: zP(z, alternative),
    estimate: diff,
    se,
    n: a.n + b.n,
    missing: a.missing + b.missing,
    alternative,
    method: "Two-sample z test (known σ1 and σ2)",
  };
}

export function twoMeanZInterval(
  aCells: Array<string | number | null | undefined>,
  bCells: Array<string | number | null | undefined>,
  sigma1: number,
  sigma2: number,
  level = 0.95,
): IntervalResult {
  if (!(sigma1 > 0 && sigma2 > 0)) throw new Error("Both known population SDs must be greater than 0.");
  const a = collectNumeric(aCells);
  const b = collectNumeric(bCells);
  if (a.n < 1 || b.n < 1) throw new Error("A two-sample z interval needs at least 1 numeric value in each sample.");
  const ma = meanAndVariance(a.values);
  const mb = meanAndVariance(b.values);
  const diff = ma.mean - mb.mean;
  const se = Math.sqrt((sigma1 * sigma1) / a.n + (sigma2 * sigma2) / b.n);
  const z = qnorm(1 - (1 - level) / 2);
  return {
    estimate: diff,
    se,
    level,
    lower: diff - z * se,
    upper: diff + z * se,
    n: a.n + b.n,
    missing: a.missing + b.missing,
    method: "Two-sample z interval (known σ1 and σ2)",
  };
}
