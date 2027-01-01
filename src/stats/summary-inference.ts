import { pchisqUpper, pf, pnorm, pt, qnorm, qt } from "./distributions";
import type { Alternative, IntervalResult, TestResult } from "./inference";

function tP(t: number, df: number, alternative: Alternative): number {
  if (alternative === "less") return pt(t, df);
  if (alternative === "greater") return 1 - pt(t, df);
  return 2 * (1 - pt(Math.abs(t), df));
}

export function oneMeanFromSummary(
  n: number,
  mean: number,
  sd: number,
  mu0: number,
  alternative: Alternative = "two",
): TestResult {
  if (!(n > 1) || !(sd > 0)) throw new Error("Enter n of at least 2 and a sample SD greater than 0.");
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
    alternative,
    method: "One-sample t test (summary statistics)",
  };
}

export function oneMeanIntervalFromSummary(n: number, mean: number, sd: number, level = 0.95): IntervalResult {
  if (!(n > 1) || !(sd > 0)) throw new Error("Enter n of at least 2 and a sample SD greater than 0.");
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
    method: "One-sample t interval (summary statistics)",
  };
}

export function twoMeanFromSummary(
  n1: number,
  mean1: number,
  sd1: number,
  n2: number,
  mean2: number,
  sd2: number,
  alternative: Alternative = "two",
  pooled = false,
  delta0 = 0,
): TestResult {
  if (!(n1 > 1 && n2 > 1) || !(sd1 >= 0 && sd2 >= 0)) throw new Error("Enter n of at least 2 and a sample SD of at least 0 for each sample.");
  const diff = mean1 - mean2;
  let se: number;
  let df: number;
  let method: string;
  if (pooled) {
    const sp2 = ((n1 - 1) * sd1 * sd1 + (n2 - 1) * sd2 * sd2) / (n1 + n2 - 2);
    se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
    method = "Two-sample t test (pooled variance, summary statistics)";
  } else {
    const v1 = (sd1 * sd1) / n1;
    const v2 = (sd2 * sd2) / n2;
    se = Math.sqrt(v1 + v2);
    df = ((v1 + v2) * (v1 + v2)) / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
    method = "Two-sample t test (Welch, summary statistics)";
  }
  if (!(se > 0) || !Number.isFinite(df)) throw new Error("Both samples have SD 0, so the two-sample t statistic is undefined.");
  const t = (diff - delta0) / se;
  return { statistic: t, df, pValue: tP(t, df, alternative), estimate: diff, se, n: n1 + n2, alternative, method };
}

export function twoMeanIntervalFromSummary(
  n1: number,
  mean1: number,
  sd1: number,
  n2: number,
  mean2: number,
  sd2: number,
  level = 0.95,
  pooled = false,
): IntervalResult {
  const test = twoMeanFromSummary(n1, mean1, sd1, n2, mean2, sd2, "two", pooled, 0);
  const tcrit = qt(1 - (1 - level) / 2, test.df!);
  return {
    estimate: test.estimate,
    se: test.se,
    level,
    lower: test.estimate - tcrit * test.se,
    upper: test.estimate + tcrit * test.se,
    df: test.df,
    n: test.n,
    method: pooled
      ? "Two-sample t interval (pooled variance, summary statistics)"
      : "Two-sample t interval (Welch, summary statistics)",
  };
}

export function pairedFromSummary(
  n: number,
  meanDiff: number,
  sdDiff: number,
  mu0 = 0,
  alternative: Alternative = "two",
): TestResult {
  if (!(n > 1) || !(sdDiff > 0)) throw new Error("Enter n of at least 2 and an SD of the differences greater than 0.");
  const se = sdDiff / Math.sqrt(n);
  const df = n - 1;
  const t = (meanDiff - mu0) / se;
  return {
    statistic: t,
    df,
    pValue: tP(t, df, alternative),
    estimate: meanDiff,
    se,
    n,
    alternative,
    method: "Paired t test (summary of differences)",
  };
}

export function pairedIntervalFromSummary(n: number, meanDiff: number, sdDiff: number, level = 0.95): IntervalResult {
  if (!(n > 1) || !(sdDiff > 0)) throw new Error("Enter n of at least 2 and an SD of the differences greater than 0.");
  const se = sdDiff / Math.sqrt(n);
  const df = n - 1;
  const tcrit = qt(1 - (1 - level) / 2, df);
  return {
    estimate: meanDiff,
    se,
    level,
    lower: meanDiff - tcrit * se,
    upper: meanDiff + tcrit * se,
    df,
    n,
    method: "Paired t interval (summary of differences)",
  };
}

export function anovaFromSummary(groups: Array<{ name: string; n: number; mean: number; sd: number }>) {
  const k = groups.length;
  if (k < 2) throw new Error("One-way ANOVA needs at least 2 groups.");
  const N = groups.reduce((s, g) => s + g.n, 0);
  const grand = groups.reduce((s, g) => s + g.mean * g.n, 0) / N;
  let ssBetween = 0;
  let ssWithin = 0;
  for (const g of groups) {
    ssBetween += g.n * (g.mean - grand) ** 2;
    ssWithin += (g.n - 1) * g.sd * g.sd;
  }
  const dfBetween = k - 1;
  const dfWithin = N - k;
  if (!(dfWithin > 0)) throw new Error("One-way ANOVA needs more observations than groups so the within-group degrees of freedom are at least 1.");
  const msBetween = ssBetween / dfBetween;
  const msWithin = ssWithin / dfWithin;
  if (!(msWithin > 0)) throw new Error("Every group has SD 0, so the ANOVA F statistic is undefined.");
  const f = msBetween / msWithin;
  const pValue = 1 - pf(f, dfBetween, dfWithin);
  return {
    groups: groups.map((g) => ({ ...g, se: g.sd / Math.sqrt(g.n) })),
    dfBetween,
    dfWithin,
    ssBetween,
    ssWithin,
    msBetween,
    msWithin,
    f,
    pValue,
    method: "One-way ANOVA (summary statistics)",
  };
}

export function chiSquareIndependenceFromCounts(counts: number[][]): {
  statistic: number;
  df: number;
  pValue: number;
  expected: number[][];
  warning?: string;
} {
  const rows = counts.length;
  const cols = counts[0]?.length ?? 0;
  const rowTotals = counts.map((r) => r.reduce((s, v) => s + v, 0));
  const colTotals = Array.from({ length: cols }, (_, j) => counts.reduce((s, r) => s + r[j], 0));
  const total = rowTotals.reduce((s, v) => s + v, 0);
  const expected = counts.map((_, i) => colTotals.map((c) => (total === 0 ? 0 : (rowTotals[i] * c) / total)));
  let stat = 0;
  let small = false;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const e = expected[i][j];
      if (e < 5) small = true;
      if (e > 0) stat += ((counts[i][j] - e) ** 2) / e;
    }
  }
  const df = (rows - 1) * (cols - 1);
  if (!(df > 0) || !(total > 0)) {
    throw new Error("A chi-square test of independence needs at least 2 rows, 2 columns, and a positive total.");
  }
  return {
    statistic: stat,
    df,
    pValue: pchisqUpper(stat, df),
    expected,
    warning: small ? "At least one expected count is less than 5. The chi-square approximation may be unreliable; textbooks usually require every expected count to be at least 5." : undefined,
  };
}

export function oneMeanZFromSummary(
  n: number,
  mean: number,
  sigma: number,
  mu0: number,
  alternative: Alternative = "two",
): TestResult {
  if (!(n > 0) || !(sigma > 0) || !Number.isFinite(mean)) throw new Error("Enter n of at least 1, a mean, and a known population SD σ greater than 0.");
  const se = sigma / Math.sqrt(n);
  const z = (mean - mu0) / se;
  const pValue = alternative === "less" ? pnorm(z) : alternative === "greater" ? 1 - pnorm(z) : 2 * (1 - pnorm(Math.abs(z)));
  return { statistic: z, pValue, estimate: mean, se, n, alternative, method: "One-sample z test (known σ, summary statistics)" };
}

export function oneMeanZIntervalFromSummary(n: number, mean: number, sigma: number, level = 0.95): IntervalResult {
  if (!(n > 0) || !(sigma > 0) || !Number.isFinite(mean)) throw new Error("Enter n of at least 1, a mean, and a known population SD σ greater than 0.");
  const se = sigma / Math.sqrt(n);
  const z = qnorm(1 - (1 - level) / 2);
  return { estimate: mean, se, level, lower: mean - z * se, upper: mean + z * se, n, method: "One-sample z interval (known σ, summary statistics)" };
}

export function twoMeanZFromSummary(
  n1: number,
  mean1: number,
  sigma1: number,
  n2: number,
  mean2: number,
  sigma2: number,
  alternative: Alternative = "two",
): TestResult {
  if (!(n1 > 0 && n2 > 0) || !(sigma1 > 0 && sigma2 > 0)) throw new Error("Enter both sample sizes and known population SDs greater than 0.");
  const diff = mean1 - mean2;
  const se = Math.sqrt((sigma1 * sigma1) / n1 + (sigma2 * sigma2) / n2);
  const z = diff / se;
  const pValue = alternative === "less" ? pnorm(z) : alternative === "greater" ? 1 - pnorm(z) : 2 * (1 - pnorm(Math.abs(z)));
  return { statistic: z, pValue, estimate: diff, se, n: n1 + n2, alternative, method: "Two-sample z test (known σ1 and σ2, summary statistics)" };
}

export function twoMeanZIntervalFromSummary(
  n1: number,
  mean1: number,
  sigma1: number,
  n2: number,
  mean2: number,
  sigma2: number,
  level = 0.95,
): IntervalResult {
  const test = twoMeanZFromSummary(n1, mean1, sigma1, n2, mean2, sigma2);
  const z = qnorm(1 - (1 - level) / 2);
  return {
    estimate: test.estimate,
    se: test.se,
    level,
    lower: test.estimate - z * test.se,
    upper: test.estimate + z * test.se,
    n: test.n,
    method: "Two-sample z interval (known σ1 and σ2, summary statistics)",
  };
}

export function oneProportionZ(successes: number, n: number, p0: number): { z: number; pTwo: number } {
  const phat = successes / n;
  const se = Math.sqrt((p0 * (1 - p0)) / n);
  const z = (phat - p0) / se;
  return { z, pTwo: 2 * (1 - pnorm(Math.abs(z))) };
}
