import { useEffect, useMemo, useState } from "react";
import {
  chiSquareGof,
  chiSquareIndependence,
  collectNumeric,
  meanAndVariance,
  oneMeanInterval,
  oneMeanTest,
  oneMeanZInterval,
  oneMeanZTest,
  oneProportionInterval,
  oneProportionTest,
  oneWayAnova,
  pairedInterval,
  pairedTest,
  twoMeanInterval,
  twoMeanTest,
  twoMeanZInterval,
  twoMeanZTest,
  twoProportionInterval,
  twoProportionTest,
  type Alternative,
} from "../stats";
import {
  anovaFromSummary,
  chiSquareIndependenceFromCounts,
  oneMeanFromSummary,
  oneMeanIntervalFromSummary,
  oneMeanZFromSummary,
  oneMeanZIntervalFromSummary,
  pairedFromSummary,
  pairedIntervalFromSummary,
  twoMeanFromSummary,
  twoMeanIntervalFromSummary,
  twoMeanZFromSummary,
  twoMeanZIntervalFromSummary,
} from "../stats/summary-inference";
import { tukeyHsd } from "../stats/tukey";
import { formatDisplay, formatInteger, formatPValue } from "../format/number";
import type { PValueCurveSpec } from "../stats/pvalue-curve";
import { explainCard } from "../stats/explain-card";
import { interpretationFromCard } from "../results/from-card";
import type { ProcedureResult } from "../results/types";
import { t } from "../i18n/runtime";
import { Data, Phrase } from "../i18n/Phrase";
import { assessConditions, sampleStatisticForNullCheck, splitStacked, type ConditionItem } from "../stats/conditions";
import { hypothesizedMatchesSample, nullMatchWarning } from "../stats/null-match";
import { ModalDialog } from "./ModalDialog";
import { decodeWhere, rowsMatching } from "../stats/where";
import { draftFromWhere, WhereFields, encodeWhereDraft } from "./WhereFields";
import { DisplayDigits } from "./DisplayDigits";
import { headerLabel, MathMark, StatPhrase } from "./stat-text";

export type InferenceProc =
  | "one-prop"
  | "two-prop"
  | "one-mean"
  | "two-means"
  | "paired"
  | "gof"
  | "independence"
  | "anova";

const TITLES: Record<InferenceProc, string> = {
  "one-prop": "One Proportion",
  "two-prop": "Two Proportions",
  "one-mean": "One Mean",
  "two-means": "Two Means",
  paired: "Paired Differences",
  gof: "Chi-Square Goodness-of-Fit",
  independence: "Chi-Square Independence",
  anova: "One-Way ANOVA",
};

export interface InferenceCard {
  title: string;
  variable: string;
  hypotheses: string;
  sampleCaption: string;
  sampleColumns: string[];
  sampleRows: Array<Array<string | number>>;
  testCaption: string;
  testColumns: string[];
  testRows: Array<Array<string | number>>;
  intervalCaption?: string;
  intervalColumns?: string[];
  intervalRows?: Array<Array<string | number>>;
  pValue: number;
  alpha: number;
  method: string;
  gaise: string;
  curve?: PValueCurveSpec;
  conditions?: ConditionItem[];
  nullWarning?: string;
  recipe?: InferenceRecipe;
  intervalOnly?: boolean;
  lower?: number;
  upper?: number;
  interpretation?: ProcedureResult;
}

function cells(columns: string[], rows: string[][], name: string): string[] {
  const i = columns.indexOf(name);
  return i < 0 ? [] : rows.map((r) => r[i] ?? "");
}

function successCount(values: string[], success: string): { x: number; n: number } {
  let x = 0;
  let n = 0;
  for (const v of values) {
    const t = v.trim();
    if (!t) continue;
    n += 1;
    if (t === success) x += 1;
  }
  return { x, n };
}

export interface InferenceRecipe {
proc: InferenceProc;
mode: "data" | "summary";
column: string;
column2: string;
group: string;
success: string;
alt: Alternative;
level: string;
nullValue: string;
pooled: boolean;
useZ: boolean;
sigma: string;
sigma2: string;
tukey: boolean;
alpha: string;
summary: string;
layout?: "columns" | "stacked";
group1?: string;
group2?: string;
where?: string;
  goal?: "test" | "interval";
}

export function computeInference(recipe: InferenceRecipe, columns: string[], rows: string[][], numericColumns: string[]): InferenceCard {
  const card = computeInferenceCard(recipe, columns, rows, numericColumns);
  const row = card.intervalRows?.[0];
  const lower = typeof row?.[0] === "number" ? row[0] : undefined;
  const upper = typeof row?.[1] === "number" ? row[1] : undefined;
  const intervalOnly = recipe.goal === "interval";
  const interpretation = interpretationFromCard({ ...card, recipe, lower, upper, intervalOnly });
  const method = intervalOnly ? card.method.replace(/^.*?\.\s*/, "") : card.method;
  return { ...card, recipe, intervalOnly, lower, upper, interpretation, method: intervalOnly ? method : card.method };
}

function computeInferenceCard(recipe: InferenceRecipe, columns: string[], rows: string[][], numericColumns: string[]): InferenceCard {
const { proc, mode, column, column2, group, success, alt, level, nullValue, pooled, useZ, sigma, sigma2, tukey, alpha, summary, layout, group1, group2 } = recipe;
rows = rowsMatching(columns, rows, decodeWhere(recipe.where));
const stacked = layout === "stacked" && mode === "data" && (proc === "two-means" || proc === "two-prop")
  ? splitStacked(columns, rows, column, group, group1, group2)
  : null;
const title = TITLES[proc];
const numeric = numericColumns;
const successChoices = [...new Set(cells(columns, rows, column).map((v) => v.trim()).filter(Boolean))].slice(0, 30);

  const conf = Number(level);
  if (!(conf > 0 && conf < 1)) throw new Error("Confidence level must be between 0 and 1.");
  if (mode === "summary" && summary.trim() === "" && proc !== "gof" && proc !== "independence" && proc !== "anova") {
    throw new Error("Enter the summary values.");
  }
  if (recipe.goal !== "interval" && (proc === "one-prop" || proc === "one-mean" || proc === "paired") && nullValue.trim() === "") {
    throw new Error(proc === "one-prop" ? "Enter the null proportion." : "Enter the null value.");
  }
  const mu0 = Number(nullValue);
  const alphaValue = Number(alpha);
  if (!(alphaValue > 0 && alphaValue < 1)) throw new Error("Significance level α must be between 0 and 1.");

  if (proc === "one-prop") {
    let x: number;
    let n: number;
    if (mode === "summary") {
      const [xs, ns, p0s] = summary.split(",").map((s) => Number(s.trim()));
      x = xs; n = ns;
      if (!Number.isInteger(x) || !Number.isInteger(n) || n < 1 || x < 0 || x > n) throw new Error("Successes and n must be whole numbers with 0 ≤ x ≤ n and n at least 1.");
      const test = oneProportionTest(x, n, Number.isFinite(p0s) ? p0s : 0.5, alt);
      const ci = oneProportionInterval(x, n, conf);
      return propCard(title, test, ci, `the population`, x, n, Number.isFinite(p0s) ? p0s : 0.5, alt, alphaValue);
    }
    const counted = successCount(cells(columns, rows, column), success || successChoices[0] || "");
    x = counted.x; n = counted.n;
    if (n === 0) throw new Error("Choose a column and the value that counts as a success.");
    const p0 = Number(nullValue);
    const test = oneProportionTest(x, n, p0, alt);
    const ci = oneProportionInterval(x, n, conf);
    return propCard(title, test, ci, column, x, n, p0, alt, alphaValue);
  }

  if (proc === "two-prop") {
    let x1: number, n1: number, x2: number, n2: number;
    if (mode === "summary") {
      [x1, n1, x2, n2] = summary.split(",").map((s) => Number(s.trim()));
    } else {
      const a = successCount(stacked ? stacked.sample1 : cells(columns, rows, column), success || successChoices[0] || "");
      const b = successCount(stacked ? stacked.sample2 : cells(columns, rows, column2), success || successChoices[0] || "");
      x1 = a.x; n1 = a.n; x2 = b.x; n2 = b.n;
    }
    if (![x1, n1, x2, n2].every((value) => Number.isInteger(value)) || n1 < 1 || n2 < 1 || x1 < 0 || x2 < 0 || x1 > n1 || x2 > n2) {
      throw new Error("Successes and sample sizes must be whole numbers with 0 ≤ x ≤ n and n at least 1.");
    }
    const test = twoProportionTest(x1, n1, x2, n2, alt);
    const ci = twoProportionInterval(x1, n1, x2, n2, conf);
    return {
      title,
      variable: mode === "summary" ? "Two sample proportions" : stacked ? `${column} by ${group}` : `${column} and ${column2}`,
      hypotheses: hypotheses("p₁ − p₂", 0, alt),
      sampleCaption: "Sample statistics",
      sampleColumns: ["Sample", "n", "x", "p̂"],
      sampleRows: [
        ["Sample 1", n1, x1, x1 / n1],
        ["Sample 2", n2, x2, x2 / n2],
        ["Difference", n1 + n2, "—", test.estimate],
      ],
      testCaption: "Two-proportion z test",
      testColumns: ["z", "P-value", "Pooled SE"],
      testRows: [[test.statistic, test.pValue, test.se]],
      intervalCaption: `${conf * 100}% confidence interval for p₁ − p₂`,
      intervalColumns: ["Lower", "Upper", "Unpooled SE"],
      intervalRows: [[ci.lower, ci.upper, ci.se]],
      pValue: test.pValue,
      alpha: alphaValue,
      method: `${test.method}. ${ci.method}.`,
      gaise: "Check that both samples are random or randomized, and that each group has at least about 10 successes and 10 failures before using the normal approximation.",
      curve: { family: "z", statistic: test.statistic, alternative: alt, pValue: test.pValue },
    };
  }

  if (proc === "one-mean") {
    const knownSigma = Number(sigma);
    const test = mode === "summary"
      ? (() => {
          const [n, mean, sd] = summary.split(",").map((s) => Number(s.trim()));
          if (useZ) {
            return { test: oneMeanZFromSummary(n, mean, knownSigma, mu0, alt), ci: oneMeanZIntervalFromSummary(n, mean, knownSigma, conf), n, missing: 0, sampleSd: knownSigma };
          }
          if (!(n > 1) || !(sd >= 0)) throw new Error("Enter n, mean, and SD.");
          return { test: oneMeanFromSummary(n, mean, sd, mu0, alt), ci: oneMeanIntervalFromSummary(n, mean, sd, conf), n, missing: 0, sampleSd: sd };
        })()
      : (() => {
          const col = cells(columns, rows, column);
          const sample = collectNumeric(col);
          if (useZ) {
            if (!(knownSigma > 0)) throw new Error("Enter a known population SD σ greater than 0.");
            return { test: oneMeanZTest(col, mu0, knownSigma, alt), ci: oneMeanZInterval(col, knownSigma, conf), n: sample.n, missing: sample.missing, sampleSd: knownSigma };
          }
          if (sample.n < 2) throw new Error("One Mean needs at least 2 numeric values.");
          const tTest = oneMeanTest(col, mu0, alt);
          return { test: tTest, ci: oneMeanInterval(col, conf), n: sample.n, missing: sample.missing, sampleSd: sampleSd(tTest.se, sample.n) };
        })();
    return meanCard(title, mode === "summary" ? "Summary of one sample" : column, "μ", mu0, alt, test.test, test.ci, alphaValue,
      useZ
        ? "Use a z procedure only when the population SD is known. The sample should be random, and the population should be normal or the sample large enough that the sampling distribution of the mean is close to normal."
        : "Use a t procedure when the sample is random and the population is normal or the sample is large enough that the sampling distribution of the mean is close to normal. Look for outliers.",
      useZ ? ["n", "x̄", "σ", "SE", "Missing or dropped"] : ["n", "x̄", "s", "SE", "Missing or dropped"],
      [[test.n, test.test.estimate, test.sampleSd, test.test.se, test.missing]]);
  }

  if (proc === "two-means") {
    let test;
    let ci;
    let n1: number;
    let mean1: number;
    let sd1: number;
    let n2: number;
    let mean2: number;
    let sd2: number;
    if (mode === "summary") {
      const nums = summary.split(",").map((s) => Number(s.trim()));
      if (nums.length < 6 || nums.some((v) => !Number.isFinite(v))) throw new Error(useZ ? "Enter n1, mean1, σ1, n2, mean2, σ2." : "Enter n1, mean1, SD1, n2, mean2, SD2.");
      [n1, mean1, sd1, n2, mean2, sd2] = nums;
      if (useZ) {
        test = twoMeanZFromSummary(n1, mean1, sd1, n2, mean2, sd2, alt);
        ci = twoMeanZIntervalFromSummary(n1, mean1, sd1, n2, mean2, sd2, conf);
      } else {
        test = twoMeanFromSummary(n1, mean1, sd1, n2, mean2, sd2, alt, pooled);
        ci = twoMeanIntervalFromSummary(n1, mean1, sd1, n2, mean2, sd2, conf, pooled);
      }
    } else {
      const a = stacked ? stacked.sample1 : cells(columns, rows, column);
      const b = stacked ? stacked.sample2 : cells(columns, rows, column2);
      const sampleA = collectNumeric(a);
      const sampleB = collectNumeric(b);
      const statsA = meanAndVariance(sampleA.values);
      const statsB = meanAndVariance(sampleB.values);
      n1 = sampleA.n; mean1 = statsA.mean; sd1 = Math.sqrt(statsA.variance);
      n2 = sampleB.n; mean2 = statsB.mean; sd2 = Math.sqrt(statsB.variance);
      if (useZ) {
        const s1 = Number(sigma);
        const s2 = Number(sigma2);
        test = twoMeanZTest(a, b, s1, s2, alt);
        ci = twoMeanZInterval(a, b, s1, s2, conf);
        sd1 = s1;
        sd2 = s2;
      } else {
        test = twoMeanTest(a, b, alt, pooled);
        ci = twoMeanInterval(a, b, conf, pooled);
      }
    }
    return {
      title,
      variable: mode === "summary" ? "Two sample means" : stacked ? `${column} by ${group}` : `${column} − ${column2}`,
      hypotheses: hypotheses("μ₁ − μ₂", 0, alt),
      sampleCaption: "Sample statistics",
      sampleColumns: ["Sample", "n", "x̄", "s", "SE"],
      sampleRows: [
        ["Sample 1", n1, mean1, sd1, sd1 / Math.sqrt(n1)],
        ["Sample 2", n2, mean2, sd2, sd2 / Math.sqrt(n2)],
        ["Difference", n1 + n2, test.estimate, "—", test.se],
      ],
      testCaption: useZ ? "Two Means z test" : "Two Means test",
      testColumns: useZ ? ["z", "P-value"] : ["Statistic", "df", "P-value"],
      testRows: useZ ? [[test.statistic, test.pValue]] : [[test.statistic, test.df ?? "—", test.pValue]],
      intervalCaption: `${ci.level * 100}% confidence interval`,
      intervalColumns: ["Lower", "Upper"],
      intervalRows: [[ci.lower, ci.upper]],
      pValue: test.pValue,
      alpha: alphaValue,
      method: `${test.method}. ${ci.method}.`,
      gaise: "Welch’s unpooled t is the default. Use the pooled option only when equal population SDs are reasonable. Both samples should be independent.",
      curve: { family: useZ ? "z" : "t", statistic: test.statistic, df: test.df, alternative: alt, pValue: test.pValue },
    };
  }

  if (proc === "paired") {
    let test;
    let ci;
    if (mode === "summary") {
      const [n, mean, sd] = summary.split(",").map((s) => Number(s.trim()));
      if (!(n > 1)) throw new Error("Enter n, mean difference, and SD of the differences.");
      test = pairedFromSummary(n, mean, sd, mu0, alt);
      ci = pairedIntervalFromSummary(n, mean, sd, conf);
    } else {
      const a = cells(columns, rows, column);
      const b = cells(columns, rows, column2);
      const t = pairedTest(a, b, mu0, alt);
      test = t;
      ci = pairedInterval(a, b, conf);
    }
    const dropped = "dropped" in test ? Number(test.dropped) : 0;
    return meanCard(title, mode === "summary" ? "Paired differences" : `${column} − ${column2}`, "μ_d", mu0, alt, test, ci, alphaValue,
      "Pairs must be dependent measurements on the same units. The t procedure applies to the differences. Incomplete pairs are dropped and counted.",
      ["n", "d̄", "s_d", "SE", "Missing or dropped"],
      [[test.n, test.estimate, sampleSd(test.se, test.n), test.se, dropped]]);
  }

  if (proc === "gof") {
    const grouped = mode === "data" ? frequencyFromColumn(cells(columns, rows, column)) : null;
    const observed = grouped ? grouped.counts : summary.split(",").map((s) => Number(s.trim()));
    const categories = grouped ? grouped.labels : observed.map((_, i) => String(i + 1));
    if (observed.length < 2 || observed.some((v) => !Number.isFinite(v) || v < 0)) throw new Error("Enter at least two observed counts.");
    const expected = expectedForGof(group, observed.length, columns, rows, column, mode);
    const result = chiSquareGof(observed, expected);
    return {
      title,
      variable: mode === "data" ? column : "Observed counts",
      hypotheses: "H₀: the category proportions equal the hypothesized proportions. Hₐ: at least one proportion differs.",
      sampleCaption: "Observed and expected counts",
      sampleColumns: ["Category", "Observed", "Expected", "Contribution"],
      sampleRows: observed.map((o, i) => [categories[i] ?? String(i + 1), o, result.expected[i], result.expected[i] > 0 ? ((o - result.expected[i]) ** 2) / result.expected[i] : 0]),
      testCaption: "Chi-square goodness-of-fit test",
      testColumns: ["χ²", "df", "P-value", "n"],
      testRows: [[result.statistic, result.df, result.pValue, result.n]],
      pValue: result.pValue,
      alpha: alphaValue,
      method: `${result.method}. ${expected ? "Expected counts follow the claimed proportions or counts." : "Expected counts use equal proportions."} ${result.warning ?? "All expected counts are at least 5."}`,
      gaise: "The goodness-of-fit test needs a random sample and expected counts that are not too small. The course default uses no continuity correction.",
      curve: { family: "chisq", statistic: result.statistic, df: result.df, alternative: "greater", pValue: result.pValue },
    };
  }

  if (proc === "independence") {
    if (mode === "summary") {
      const counts = summary.split(";").map((row) => row.split(",").map((s) => Number(s.trim())));
      if (counts.length < 2 || counts.some((r) => r.length < 2 || r.some((v) => !Number.isFinite(v)))) {
        throw new Error("Enter counts as rows separated by semicolons, for example 10, 20; 15, 25.");
      }
      const result = chiSquareIndependenceFromCounts(counts);
      const rowNames = cells(columns, rows, column);
      const colNames = group.includes("|") ? group.split("|") : [];
      const labeled = rowNames.length === counts.length && colNames.length === (counts[0]?.length ?? 0);
      return chiCard(title, labeled ? `${column} by counts` : "Summary contingency table", result.statistic, result.df, result.pValue, counts.flat().reduce((s, v) => s + v, 0),
        labeled ? ["Row", "Column", "Observed", "Expected"] : ["Cell", "Observed", "Expected"],
        counts.flatMap((row, i) => row.map((obs, j) => labeled
          ? [rowNames[i], colNames[j], obs, result.expected[i][j]]
          : [`R${i + 1}C${j + 1}`, obs, result.expected[i][j]])),
        alphaValue, result.warning);
    }
    const result = chiSquareIndependence(cells(columns, rows, column), cells(columns, rows, group));
    return chiCard(title, `${column} by ${group}`, result.statistic, result.df, result.pValue, result.n,
      ["Row", "Column", "Observed", "Expected", "Contribution"],
      result.table.rowLabels.flatMap((r, i) => result.table.colLabels.map((c, j) => [r, c, result.table.counts[i][j], result.table.expected[i][j], result.table.chiSquareContrib[i][j]])),
      alphaValue, result.warning);
  }

  // ANOVA
  let anova;
  if (mode === "summary") {
    const groups = summary.split(";").map((part, i) => {
      const [n, mean, sd] = part.split(",").map((s) => Number(s.trim()));
      return { name: `Group ${i + 1}`, n, mean, sd };
    });
    if (groups.length < 2 || groups.some((g) => !(g.n > 1) || !Number.isFinite(g.mean) || !Number.isFinite(g.sd))) {
      throw new Error("Enter each group as n, mean, SD, with groups separated by semicolons.");
    }
    anova = anovaFromSummary(groups);
  } else {
    const response = cells(columns, rows, column);
    const labels = cells(columns, rows, group);
    const buckets = new Map<string, string[]>();
    for (let i = 0; i < Math.min(response.length, labels.length); i++) {
      const g = labels[i].trim();
      if (!g) continue;
      const list = buckets.get(g) ?? [];
      list.push(response[i]);
      buckets.set(g, list);
    }
    if (buckets.size < 2) {
      // Wide layout: each numeric column is a group.
      anova = oneWayAnova(numeric.map((name) => ({ name, cells: cells(columns, rows, name) })));
    } else {
      anova = oneWayAnova([...buckets.entries()].map(([name, groupCells]) => ({ name, cells: groupCells })));
    }
  }
  const pairs = tukey ? tukeyHsd(anova.groups, anova.msWithin, anova.dfWithin, conf) : [];
  return {
    title,
    variable: mode === "summary" ? "Group summaries" : `${column} by ${group}`,
    hypotheses: "H₀: all group population means are equal. Hₐ: at least one group mean differs.",
    sampleCaption: "Group summaries",
    sampleColumns: ["Group", "n", "x̄", "s"],
    sampleRows: anova.groups.map((g) => [g.name, g.n, g.mean, g.sd]),
    testCaption: "One-way ANOVA",
    testColumns: ["Source", "df", "SS", "MS", "F", "P-value"],
    testRows: [
      ["Between groups", anova.dfBetween, anova.ssBetween, anova.msBetween, anova.f, anova.pValue],
      ["Within groups", anova.dfWithin, anova.ssWithin, anova.msWithin, "—", "—"],
    ],
    intervalCaption: tukey ? `Tukey HSD ${conf * 100}% intervals` : undefined,
    intervalColumns: tukey ? ["Groups", "Difference", "Lower", "Upper", "P-value"] : undefined,
    intervalRows: tukey ? pairs.map((p) => [`${p.group1} − ${p.group2}`, p.diff, p.lower, p.upper, p.pValue]) : undefined,
    pValue: anova.pValue,
    alpha: alphaValue,
    method: anova.method,
    gaise: "One-way ANOVA assumes independent groups, roughly normal responses or large samples, and similar spreads. Tukey HSD stays off unless you check the box.",
    curve: { family: "f", statistic: anova.f, df: anova.dfBetween, df2: anova.dfWithin, alternative: "greater", pValue: anova.pValue },
  };
}

export function InferenceDialog(props: {
  proc: InferenceProc;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onResult: (card: InferenceCard) => void;
  initial?: InferenceRecipe | null;
}) {
  const numeric = props.numericColumns;
  const start = props.initial;
  const [mode, setMode] = useState<"data" | "summary">(start?.mode ?? "data");
  const [column, setColumn] = useState(start?.column || numeric[0] || props.columns[0] || "");
  const [column2, setColumn2] = useState(start?.column2 || numeric[1] || numeric[0] || "");
  const [group, setGroup] = useState(start?.group || props.columns.find((c) => !numeric.includes(c)) || props.columns[0] || "");
  const [layout, setLayout] = useState<"columns" | "stacked">(start?.layout === "stacked" ? "stacked" : "columns");
  const [group1, setGroup1] = useState(start?.group1 ?? "");
  const [group2, setGroup2] = useState(start?.group2 ?? "");
  const stackedProc = props.proc === "two-means" || props.proc === "two-prop";
  const groupChoices = useMemo(() => {
    const index = props.columns.indexOf(group);
    if (index < 0) return [];
    const labels: string[] = [];
    for (const row of props.rows) {
      const label = (row[index] ?? "").trim();
      if (label && !labels.includes(label)) labels.push(label);
    }
    return labels;
  }, [group, props.columns, props.rows]);
  const [success, setSuccess] = useState(start?.success ?? "");
  const [alt, setAlt] = useState<Alternative>(start?.alt ?? "two");
  const [level, setLevel] = useState(start?.level ?? "0.95");
  const [nullValue, setNullValue] = useState(start?.nullValue ?? (props.proc === "one-prop" ? "0.5" : "0"));
  const [pooled, setPooled] = useState(start?.pooled ?? false);
  const [useZ, setUseZ] = useState(start?.useZ ?? false);
  const [sigma, setSigma] = useState(start?.sigma ?? "1");
  const [sigma2, setSigma2] = useState(start?.sigma2 ?? "1");
  const [tukey, setTukey] = useState(start?.tukey ?? false);
  const [alpha, setAlpha] = useState(start?.alpha ?? "0.05");
  const [goal, setGoal] = useState<"test" | "interval">(start?.goal === "interval" ? "interval" : "test");
  const parsed = (start?.summary ?? "").split(/[;,]/).map((part) => part.trim());
  const [successes, setSuccesses] = useState(props.proc === "one-prop" ? parsed[0] || "15" : parsed[0] || "40");
  const [observations, setObservations] = useState(props.proc === "one-prop" ? parsed[1] || "40" : parsed[1] || "100");
  const [successes2, setSuccesses2] = useState(parsed[2] || "30");
  const [observations2, setObservations2] = useState(parsed[3] || "100");
  const [sampleN, setSampleN] = useState(props.proc === "paired" ? parsed[0] || "15" : parsed[0] || "15");
  const [sampleMean, setSampleMean] = useState(parsed[1] || "7.9");
  const [sampleSd, setSampleSd] = useState(parsed[2] || "1.82");
  const [n2, setN2] = useState(parsed[3] || "15");
  const [mean2, setMean2] = useState(parsed[4] || "8.4");
  const [sd2, setSd2] = useState(parsed[5] || "1.5");
  const [groupN, setGroupN] = useState(["8", "8", "8"]);
  const [groupMean, setGroupMean] = useState(["10", "14", "18"]);
  const [groupSd, setGroupSd] = useState(["2", "2", "2"]);
  const [gofSummary, setGofSummary] = useState(start?.summary ?? "");
  const startExpected = parseExpectedSpec(start?.group ?? "");
  const [expectedKind, setExpectedKind] = useState(startExpected.kind);
  const [expectedText, setExpectedText] = useState(startExpected.text);
  const [expectedColumn, setExpectedColumn] = useState(startExpected.column || props.numericColumns[0] || "");
  const summary = props.proc === "one-prop"
    ? `${successes}, ${observations}, ${nullValue}`
    : props.proc === "two-prop"
      ? `${successes}, ${observations}, ${successes2}, ${observations2}`
      : props.proc === "two-means"
        ? `${sampleN}, ${sampleMean}, ${sampleSd}, ${n2}, ${mean2}, ${sd2}`
        : props.proc === "anova"
          ? groupN.map((n, i) => `${n}, ${groupMean[i]}, ${groupSd[i]}`).join("; ")
          : `${sampleN}, ${sampleMean}, ${sampleSd}`;
  const [error, setError] = useState<string | null>(null);
  const [affirmed, setAffirmed] = useState(false);
  const title = TITLES[props.proc];
  const [whereDraft, setWhereDraft] = useState(() => draftFromWhere(decodeWhere(start?.where)));
  const usesSummary = props.proc !== "gof";
  const [countCols, setCountCols] = useState(props.numericColumns.slice());
  const [typedCounts, setTypedCounts] = useState(start?.summary ?? "");

  const successChoices = useMemo(() => {
    const set = new Set(cells(props.columns, props.rows, column).map((v) => v.trim()).filter(Boolean));
    return [...set].slice(0, 30);
  }, [column, props.columns, props.rows]);
  const liveCheck = sampleStatisticForNullCheck({
    proc: props.proc,
    mode,
    column,
    column2,
    group,
    success: success || successChoices[0] || "",
    nullValue,
    summary,
    columns: props.columns,
    rows: props.rows,
  });
  const liveNullWarning = liveCheck && (hypothesizedMatchesSample(liveCheck.entered, liveCheck.sample, liveCheck.kind === "proportion") || hypothesizedMatchesSample(nullValue, liveCheck.sample, liveCheck.kind === "proportion"))
    ? nullMatchWarning(nullValue || liveCheck.entered, liveCheck.sample, liveCheck.kind)
    : "";

  function compute() {
    try {
      const card = run();
      props.onResult(card);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The procedure could not be computed.");
    }
  }

  function run(): InferenceCard {
    const selectedCounts = countCols.filter((name) => name !== column);
    const tableSummary = props.proc === "independence" && mode === "summary" && selectedCounts.length >= 2
      ? props.rows.map((row) => selectedCounts.map((name) => row[props.columns.indexOf(name)] ?? "").join(", ")).join("; ")
      : "";
    const recipe: InferenceRecipe = {
      proc: props.proc, mode, column, column2, group: props.proc === "gof" ? expectedSpec(expectedKind, expectedText, expectedColumn) : props.proc === "independence" && mode === "summary" ? selectedCounts.join("|") : group, success, alt, level, nullValue, pooled, useZ, sigma, sigma2, tukey, alpha, summary: props.proc === "gof" ? gofSummary : props.proc === "independence" && mode === "summary" ? (tableSummary || typedCounts) : summary, where: encodeWhereDraft(whereDraft),
      layout: stackedProc && mode === "data" ? layout : "columns",
      group1: group1 || groupChoices[0] || "",
      group2: group2 || groupChoices.find((label) => label !== (group1 || groupChoices[0])) || "",
      goal,
    };
    const card = { ...computeInference(recipe, props.columns, props.rows, props.numericColumns), recipe, intervalOnly: goal === "interval" };
    const context = {
      proc: props.proc,
      mode,
      column,
      column2,
      group,
      layout: stackedProc && mode === "data" ? layout : "columns",
      group1: group1 || groupChoices[0] || "",
      group2: group2 || groupChoices.find((label) => label !== (group1 || groupChoices[0])) || "",
      success: success || successChoices[0] || "",
      nullValue,
      summary,
      columns: props.columns,
      rows: rowsMatching(props.columns, props.rows, decodeWhere(recipe.where)),
    };
    const conditions = assessConditions(context, card.method);
    const random = conditions.find((item) => item.id === "random");
    if (affirmed && random) {
      random.tone = "ok";
      random.text = "Independence: you confirmed that the sample is random or that treatments were randomly assigned.";
    } else if (!affirmed) {
      conditions.push({
        id: "random-caution",
        tone: "warn",
        text: "Caution: you did not confirm that the sample is random or randomly assigned. Treat the inference as a calculation, not as evidence about a population, until that condition is checked.",
      });
    }
    const check = sampleStatisticForNullCheck(context);
    const nullWarning = check && (hypothesizedMatchesSample(check.entered, check.sample, check.kind === "proportion") || hypothesizedMatchesSample(nullValue, check.sample, check.kind === "proportion"))
      ? nullMatchWarning(nullValue || check.entered, check.sample, check.kind)
      : undefined;
    return { ...card, conditions, nullWarning };
  }


  return (
    <ModalDialog labelledBy="inf-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="inf-h">{t(title)}</h2>
      <div className="dialog-split">
      {usesSummary && (
        <fieldset className="survey-q">
          <legend>{t("Input")}</legend>
          <label className="check"><input type="radio" name="inf-mode" checked={mode === "data"} onChange={() => setMode("data")} /> {t("With data")}</label>
          <label className="check"><input type="radio" name="inf-mode" checked={mode === "summary"} onChange={() => setMode("summary")} /> {t("With summary")}</label>
        </fieldset>
      )}
      {props.proc !== "gof" && props.proc !== "independence" && props.proc !== "anova" && (
        <fieldset className="survey-q">
          <legend>{t("Analysis")}</legend>
          <label className="check"><input type="radio" name="inf-goal" checked={goal === "test"} onChange={() => setGoal("test")} /> {t("Hypothesis test")}</label>
          <label className="check"><input type="radio" name="inf-goal" checked={goal === "interval"} onChange={() => setGoal("interval")} /> {t("Confidence interval")}</label>
        </fieldset>
      )}
      </div>
      {goal !== "interval" && props.proc !== "gof" && props.proc !== "independence" && props.proc !== "anova" && (
        <div className="hypothesis-live">
          <p>H₀: <MathMark mark={hypothesisSymbol(props.proc)} /> = {hypothesisNull(props.proc, nullValue)}</p>
          <p>
            Hₐ: <MathMark mark={hypothesisSymbol(props.proc)} />{" "}
            <select className="compact-input" aria-label={t("Alternative sign")} value={alt} onChange={(e) => setAlt(e.target.value as Alternative)}>
              <option value="two">≠</option>
              <option value="less">&lt;</option>
              <option value="greater">&gt;</option>
            </select>{" "}
            {hypothesisNull(props.proc, nullValue)}
          </p>
        </div>
      )}
      {mode === "data" && stackedProc && (
        <fieldset className="survey-q">
          <legend>{t("Data layout")}</legend>
          <label className="check"><input type="radio" name="inf-layout" checked={layout === "columns"} onChange={() => setLayout("columns")} /> {t("Two columns")}</label>
          <label className="check"><input type="radio" name="inf-layout" checked={layout === "stacked"} onChange={() => setLayout("stacked")} /> {t("One column and a group column")}</label>
        </fieldset>
      )}
      {mode === "data" && props.proc !== "anova" && props.proc !== "independence" && props.proc !== "gof" && (
        <div className="dialog-split">
          <div className="field">
            <label htmlFor="inf-col">{t(stackedProc && layout === "stacked" ? (props.proc === "two-prop" ? "Column" : "Response column") : props.proc === "two-means" || props.proc === "paired" || props.proc === "two-prop" ? "First column" : "Column")}</label>
            <select id="inf-col" value={column} onChange={(e) => setColumn(e.target.value)}>
              {(props.proc.includes("prop") ? props.columns : numeric).map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          {(props.proc === "two-means" || props.proc === "paired" || props.proc === "two-prop") && !(stackedProc && layout === "stacked") && (
            <div className="field">
              <label htmlFor="inf-col2">{t("Second column")}</label>
              <select id="inf-col2" value={column2} onChange={(e) => setColumn2(e.target.value)}>
                {(props.proc === "two-prop" ? props.columns : numeric).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          )}
          {stackedProc && layout === "stacked" && (
            <>
              <div className="field">
                <label htmlFor="inf-stack-group">{t("Group column")}</label>
                <select id="inf-stack-group" value={group} onChange={(e) => { setGroup(e.target.value); setGroup1(""); setGroup2(""); }}>
                  {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="inf-group1">{t("Group 1")}</label>
                <select id="inf-group1" value={group1 || groupChoices[0] || ""} onChange={(e) => setGroup1(e.target.value)}>
                  {groupChoices.map((label) => <option key={label} lang="en">{label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="inf-group2">{t("Group 2")}</label>
                <select id="inf-group2" value={group2 || groupChoices.find((label) => label !== (group1 || groupChoices[0])) || ""} onChange={(e) => setGroup2(e.target.value)}>
                  {groupChoices.map((label) => <option key={label} lang="en">{label}</option>)}
                </select>
              </div>
            </>
          )}
          {goal !== "interval" && (props.proc === "one-prop" || props.proc === "one-mean" || props.proc === "paired") && props.proc !== "paired" && (
            <div className="field">
              <label htmlFor="inf-null">{props.proc === "one-prop" ? <>{t("Null proportion")} <MathMark mark="p0" /></> : t("Null value")}</label>
              <input id="inf-null" className="compact-input" value={nullValue} onChange={(e) => setNullValue(e.target.value)} aria-describedby={liveNullWarning ? "null-match-warn" : undefined} />
            </div>
          )}
        </div>
      )}
      {mode === "data" && (props.proc === "gof") && (
        <div className="field">
          <label htmlFor="inf-gof">{t("Column of categories")}</label>
          <select id="inf-gof" value={column} onChange={(e) => setColumn(e.target.value)}>
            {props.columns.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {mode === "summary" && props.proc === "independence" && (
        <>
          <div className="field">
            <label htmlFor="inf-resp">{t("Row label column")}</label>
            <select id="inf-resp" value={column} onChange={(e) => setColumn(e.target.value)}>
              {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          <fieldset className="sample-cols">
            <legend>{t("Count columns")}</legend>
            {props.numericColumns.filter((c) => c !== column).map((c) => (
              <label key={c} className="check">
                <input
                  type="checkbox"
                  checked={countCols.includes(c)}
                  onChange={(e) => setCountCols((current) => e.target.checked ? [...current, c] : current.filter((name) => name !== c))}
                />
                <span lang="en">{c}</span>
              </label>
            ))}
          </fieldset>
          <div className="field">
            <label htmlFor="inf-ind-sum">{t("Or enter counts as rows separated by semicolons")}</label>
            <input id="inf-ind-sum" value={typedCounts} onChange={(e) => { setTypedCounts(e.target.value); setCountCols([]); }} />
          </div>
        </>
      )}
      {mode === "data" && (props.proc === "independence" || props.proc === "anova") && (
        <div className="dialog-split">
          <div className="field">
            <label htmlFor="inf-resp">{t(props.proc === "anova" ? "Response column" : "Row variable")}</label>
            <select id="inf-resp" value={column} onChange={(e) => setColumn(e.target.value)}>
              {(props.proc === "anova" ? numeric : props.columns).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="inf-group">{t(props.proc === "anova" ? "Group column" : "Column variable")}</label>
            <select id="inf-group" value={group} onChange={(e) => setGroup(e.target.value)}>
              {props.columns.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
      )}
      {mode === "data" && (props.proc === "one-prop" || props.proc === "two-prop") && (
        <div className="field">
          <label htmlFor="inf-success">{t("Success value")}</label>
          <input id="inf-success" value={success} onChange={(e) => setSuccess(e.target.value)} placeholder={successChoices[0] ?? "Yes"} />
        </div>
      )}
      {mode === "summary" && usesSummary && (
        <div className="summary-fields">
          {props.proc === "one-prop" && (
            <>
              <label>{t("Number of successes")}<input className="compact-input" value={successes} onChange={(e) => setSuccesses(e.target.value)} /></label>
              <label>{t("Number of observations")}<input className="compact-input" value={observations} onChange={(e) => setObservations(e.target.value)} /></label>
            </>
          )}
          {props.proc === "two-prop" && (
            <>
              <label>{t("Sample 1 successes")}<input className="compact-input" value={successes} onChange={(e) => setSuccesses(e.target.value)} /></label>
              <label>{t("Sample 1 observations")}<input className="compact-input" value={observations} onChange={(e) => setObservations(e.target.value)} /></label>
              <label>{t("Sample 2 successes")}<input className="compact-input" value={successes2} onChange={(e) => setSuccesses2(e.target.value)} /></label>
              <label>{t("Sample 2 observations")}<input className="compact-input" value={observations2} onChange={(e) => setObservations2(e.target.value)} /></label>
            </>
          )}
          {(props.proc === "one-mean" || props.proc === "paired") && (
            <>
              <label>{t(props.proc === "paired" ? "Number of pairs" : "Sample size")}<input className="compact-input" value={sampleN} onChange={(e) => setSampleN(e.target.value)} /></label>
              <label>{t(props.proc === "paired" ? "Mean difference" : "Sample mean")}<input className="compact-input" value={sampleMean} onChange={(e) => setSampleMean(e.target.value)} /></label>
              <label>{t(props.proc === "paired" ? "SD of differences" : "Sample SD")}<input className="compact-input" value={sampleSd} onChange={(e) => setSampleSd(e.target.value)} /></label>
              {props.proc === "one-mean" && (
                <label>{t("Null value")}<input className="compact-input" value={nullValue} onChange={(e) => setNullValue(e.target.value)} aria-describedby={liveNullWarning ? "null-match-warn" : undefined} /></label>
              )}
            </>
          )}
          {props.proc === "two-means" && (
            <>
              <label>{t("Sample 1 size")}<input className="compact-input" value={sampleN} onChange={(e) => setSampleN(e.target.value)} /></label>
              <label>{t("Sample 1 mean")}<input className="compact-input" value={sampleMean} onChange={(e) => setSampleMean(e.target.value)} /></label>
              <label>{t("Sample 1 SD")}<input className="compact-input" value={sampleSd} onChange={(e) => setSampleSd(e.target.value)} /></label>
              <label>{t("Sample 2 size")}<input className="compact-input" value={n2} onChange={(e) => setN2(e.target.value)} /></label>
              <label>{t("Sample 2 mean")}<input className="compact-input" value={mean2} onChange={(e) => setMean2(e.target.value)} /></label>
              <label>{t("Sample 2 SD")}<input className="compact-input" value={sd2} onChange={(e) => setSd2(e.target.value)} /></label>
            </>
          )}
          {props.proc === "anova" && groupN.map((n, i) => (
            <div key={i} className="summary-fields">
              <label>{t("Group")} {i + 1} {t("size")}<input className="compact-input" value={n} onChange={(e) => setGroupN((cur) => cur.map((v, j) => j === i ? e.target.value : v))} /></label>
              <label>{t("Group")} {i + 1} {t("mean")}<input className="compact-input" value={groupMean[i]} onChange={(e) => setGroupMean((cur) => cur.map((v, j) => j === i ? e.target.value : v))} /></label>
              <label>{t("Group")} {i + 1} SD<input className="compact-input" value={groupSd[i]} onChange={(e) => setGroupSd((cur) => cur.map((v, j) => j === i ? e.target.value : v))} /></label>
            </div>
          ))}
        </div>
      )}
      {props.proc === "gof" && (
        <>
          <div className="field">
            <label htmlFor="inf-gof-sum">{t("Or enter observed counts, separated by commas")}</label>
            <input id="inf-gof-sum" value={gofSummary} onChange={(e) => { setGofSummary(e.target.value); setMode("summary"); }} />
          </div>
          <div className="field">
            <label htmlFor="inf-expected-kind">{t("Expected")}</label>
            <select id="inf-expected-kind" value={expectedKind} onChange={(e) => setExpectedKind(e.target.value)}>
              <option value="equal">{t("All categories in equal proportion")}</option>
              <option value="proportions">{t("Claimed proportions")}</option>
              <option value="counts">{t("Expected counts")}</option>
              <option value="column">{t("Column of expected proportions")}</option>
            </select>
          </div>
          {(expectedKind === "proportions" || expectedKind === "counts") && (
            <div className="field">
              <label htmlFor="inf-expected-text">{t(expectedKind === "counts" ? "Expected counts, separated by commas" : "Claimed proportions, separated by commas")}</label>
              <input id="inf-expected-text" value={expectedText} onChange={(e) => setExpectedText(e.target.value)} />
            </div>
          )}
          {expectedKind === "column" && (
            <div className="field">
              <label htmlFor="inf-expected-col">{t("Column of expected proportions")}</label>
              <select id="inf-expected-col" value={expectedColumn} onChange={(e) => setExpectedColumn(e.target.value)}>
                {props.numericColumns.map((c) => <option key={c} lang="en">{c}</option>)}
              </select>
            </div>
          )}
        </>
      )}
      {goal !== "interval" && (props.proc === "one-prop" || props.proc === "paired") && (mode === "summary" || props.proc === "paired") && (
        <div className="field">
          <label htmlFor="inf-null">{props.proc === "one-prop" ? <>{t("Null proportion")} <MathMark mark="p0" /></> : t("Null value")}</label>
          <input id="inf-null" className="compact-input" value={nullValue} onChange={(e) => setNullValue(e.target.value)} aria-describedby={liveNullWarning ? "null-match-warn" : undefined} />
        </div>
      )}
      {liveNullWarning && <p id="null-match-warn" className="note" role="status">{t(liveNullWarning)}</p>}
      <label className="check">
        <input type="checkbox" checked={affirmed} onChange={(e) => setAffirmed(e.target.checked)} />
        {t("I confirm the sample is random or randomly assigned")}
      </label>
      {goal === "interval" && (
        <div className="field">
          <label htmlFor="inf-level">{t("Confidence level")}</label>
          <input id="inf-level" className="compact-input" value={level} onChange={(e) => setLevel(e.target.value)} />
        </div>
      )}
      {goal === "test" && (
        <div className="alpha-row">
          <div className="field">
            <label htmlFor="inf-alpha">{t("Significance level α")}</label>
            <input
              id="inf-alpha"
              className="compact-input"
              value={alpha}
              onChange={(e) => {
                const next = e.target.value;
                setAlpha(next);
                const a = Number(next);
                if (a > 0 && a < 0.5) {
                  const matched = alt === "two" ? 1 - a : 1 - 2 * a;
                  if (matched > 0 && matched < 1) setLevel(formatDisplay(matched, 4));
                }
              }}
            />
          </div>
          <p className="meta-line">{t(alt === "two" ? "The matching confidence level is 1 − α." : "For a one-sided test, the matching confidence level is 1 − 2α.")}</p>
        </div>
      )}
      {(props.proc === "one-mean" || props.proc === "two-means") && (
        <label className="check"><input type="checkbox" checked={useZ} onChange={(e) => setUseZ(e.target.checked)} /> {t("Use z with known population SD")}</label>
      )}
      {useZ && props.proc === "one-mean" && mode === "data" && (
        <div className="field">
          <label htmlFor="inf-sigma">{t("Known population SD σ")}</label>
          <input id="inf-sigma" value={sigma} onChange={(e) => setSigma(e.target.value)} />
        </div>
      )}
      {useZ && props.proc === "two-means" && mode === "data" && (
        <>
          <div className="field">
            <label htmlFor="inf-sigma">{t("Known population SD σ₁")}</label>
            <input id="inf-sigma" value={sigma} onChange={(e) => setSigma(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="inf-sigma2">{t("Known population SD σ₂")}</label>
            <input id="inf-sigma2" value={sigma2} onChange={(e) => setSigma2(e.target.value)} />
          </div>
        </>
      )}
      {props.proc === "two-means" && !useZ && (
        <label className="check"><input type="checkbox" checked={pooled} onChange={(e) => setPooled(e.target.checked)} /> {t("Use pooled variance")}</label>
      )}
      {props.proc === "anova" && (
        <label className="check"><input type="checkbox" checked={tukey} onChange={(e) => setTukey(e.target.checked)} /> {t("Tukey HSD")}</label>
      )}
      {mode === "data" && <WhereFields columns={props.columns} draft={whereDraft} onChange={setWhereDraft} />}
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="btnrow dialog-actions">
        <button type="button" className="secondary" onClick={props.onClose}>{t("Cancel")}</button>
        <button type="button" onClick={compute}>{t("Compute")}</button>
      </div>
    </ModalDialog>
  );
}

export function conditionsForRecipe(recipe: InferenceRecipe, columns: string[], rows: string[][], method: string): ConditionItem[] {
  return assessConditions({
    proc: recipe.proc,
    mode: recipe.mode,
    column: recipe.column,
    column2: recipe.column2,
    group: recipe.group,
    layout: recipe.layout,
    group1: recipe.group1,
    group2: recipe.group2,
    success: recipe.success,
    nullValue: recipe.nullValue,
    summary: recipe.summary,
    columns,
    rows,
  }, method);
}

export function inferenceDecision(card: Pick<InferenceCard, "pValue" | "alpha">, digits = 4): string {
  const shownP = formatPValue(card.pValue, digits);
  const shownAlpha = digits < 0 ? String(card.alpha) : formatDisplay(card.alpha, digits);
  if (card.pValue < card.alpha) {
    const roundsToAlpha = digits >= 0 && shownP === shownAlpha;
    return roundsToAlpha
      ? `At α = ${card.alpha}, the P-value is less than α, so we reject H₀. The displayed P-value rounds to ${shownP}.`
      : `At α = ${card.alpha}, the P-value is ${shownP}, which is less than α, so we reject H₀.`;
  }
  return `At α = ${card.alpha}, the P-value is ${shownP}, which is not less than α, so we do not reject H₀.`;
}

export function InferenceResult({ card, digits, onDigits, onEdit }: { card: InferenceCard; digits: number; onDigits: (digits: number) => void; onEdit?: () => void }) {
  const showCell = (value: string | number, column: string) => {
    if (typeof value !== "number") return value;
    if (column === "n" || column === "df" || column === "x" || column === "Observed" || column === "Missing or dropped" || column === "Category") return formatInteger(value);
    return formatDisplay(value, digits);
  };
  const intervalOnly = card.intervalOnly === true || card.recipe?.goal === "interval";
  const decision = inferenceDecision(card, digits);
  const [showCurve, setShowCurve] = useState(true);
  const [Curve, setCurve] = useState<typeof import("../charts/PValueCurve").PValueCurve | null>(null);
  useEffect(() => {
    setShowCurve(true);
  }, [card]);
  useEffect(() => {
    if (!showCurve || !card.curve) return;
    let cancelled = false;
    void import("../charts/PValueCurve").then((mod) => {
      if (!cancelled) setCurve(() => mod.PValueCurve);
    });
    return () => {
      cancelled = true;
    };
  }, [showCurve, card.curve]);
  const text = [
    card.variable,
    card.hypotheses,
    card.sampleColumns.join("\t"),
    ...card.sampleRows.map((r) => r.map((cell, j) => showCell(cell, card.sampleColumns[j] ?? "")).join("\t")),
    card.testColumns.join("\t"),
    ...card.testRows.map((r) => r.map((cell, j) => (card.testColumns[j] === "P-value" && typeof cell === "number" ? formatPValue(cell, digits) : showCell(cell, card.testColumns[j] ?? ""))).join("\t")),
    ...(card.intervalColumns && card.intervalRows
      ? [card.intervalColumns.join("\t"), ...card.intervalRows.map((r) => r.map((cell, j) => (card.intervalColumns?.[j] === "P-value" && typeof cell === "number" ? formatPValue(cell, digits) : showCell(cell, card.intervalColumns?.[j] ?? ""))).join("\t"))]
      : []),
  ].join("\n");
  return (
    <div>
      <p className="stat-math"><strong><Phrase text="Variable:" /></strong> <Data>{card.variable}</Data></p>
      {!intervalOnly && <StatPhrase text={card.hypotheses} />}
      <DisplayDigits digits={digits} onDigits={onDigits} />
      <ResultTable caption={t(card.sampleCaption)} columns={card.sampleColumns.map((c) => t(c))} rows={card.sampleRows.map((r) => r.map((cell, j) => showCell(cell, card.sampleColumns[j] ?? "")))} />
      {card.intervalCaption && card.intervalColumns && card.intervalRows && (
        <ResultTable caption={t(card.intervalCaption)} columns={card.intervalColumns.map((c) => t(c))} rows={card.intervalRows.map((r) => r.map((cell, j) => (card.intervalColumns?.[j] === "P-value" && typeof cell === "number" ? formatPValue(cell, digits) : showCell(cell, card.intervalColumns?.[j] ?? ""))))} />
      )}
      {!intervalOnly && (
        <ResultTable caption={t(card.testCaption)} columns={card.testColumns.map((c) => t(c))} rows={card.testRows.map((r) => r.map((cell, j) => (card.testColumns[j] === "P-value" && typeof cell === "number" ? formatPValue(cell, digits) : showCell(cell, card.testColumns[j] ?? ""))))} />
      )}
      {!intervalOnly && <StatPhrase text={decision} />}
      {!intervalOnly && card.curve && (
        <label className="check">
          <input type="checkbox" checked={showCurve} onChange={(e) => setShowCurve(e.target.checked)} />
          {t("Show P-value curve")}
        </label>
      )}
      {!intervalOnly && card.curve && showCurve && Curve && (
        <div className="compact-curve">
          <Curve spec={card.curve} digits={digits} />
        </div>
      )}
      <div className="note">
        <h3>{t("Interpretation")}</h3>
        {explainCard(card, digits, document.documentElement.lang === "es" ? "es" : "en").map((line) => <p key={line}>{line}</p>)}
      </div>
      <p className="meta-line"><Phrase text={card.method} /></p>
      {card.conditions && card.conditions.length > 0 && (
        <section className="note" aria-labelledby="conditions-h">
          <h3 id="conditions-h">{t("Conditions")}</h3>
          <ul>
            {card.conditions.map((item) => (
              <li key={item.id}>{t(`${item.tone === "warn" ? "Warning: " : item.tone === "ask" ? "Check: " : ""}${item.text}`)}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="gaise-box"><strong><Phrase text="Conditions &amp; Scope (GAISE):" /></strong> <Phrase text={card.gaise} /></div>
      <div className="btnrow">
        {onEdit && <button type="button" className="secondary" onClick={onEdit}>{t("Edit")}</button>}
        <button type="button" className="secondary" onClick={() => void navigator.clipboard.writeText(text)}>{t("Copy table")}</button>
      </div>
    </div>
  );
}

function ResultTable(props: { caption: string; columns: string[]; rows: Array<Array<string | number>> }) {
  return (
    <div className="tablewrap" tabIndex={0} role="region" aria-label={props.caption}>
      <table className="stat-math">
        <caption>{props.caption}</caption>
        <thead><tr>{props.columns.map((c) => <th key={c} scope="col" aria-label={headerLabel(c)} className="stat-math">{c === "p̂" || c === "x̄" || c === "s_d" || c === "μ_d" || c === "μd" || c.includes("p0") ? <MathHeader text={c} /> : c}</th>)}</tr></thead>
        <tbody>
          {props.rows.map((r, i) => <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

function MathHeader({ text }: { text: string }) {
  if (text === "p̂" || text === "x̄" || text === "s_d" || text === "μ_d" || text === "μd") return <MathMark mark={text} />;
  const parts = text.split(/(p0)/);
  return <>{parts.map((part, i) => part === "p0" ? <MathMark key={i} mark="p0" /> : part)}</>;
}

function frequencyFromColumn(values: string[]): { labels: string[]; counts: number[] } {
  const counts = new Map<string, number>();
  for (const v of values) {
    const t = v.trim();
    if (!t) continue;
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return { labels: [...counts.keys()], counts: [...counts.values()] };
}

function parseExpectedSpec(spec: string): { kind: string; text: string; column: string } {
  if (spec.startsWith("proportions:")) return { kind: "proportions", text: spec.slice("proportions:".length), column: "" };
  if (spec.startsWith("counts:")) return { kind: "counts", text: spec.slice("counts:".length), column: "" };
  if (spec.startsWith("column:")) return { kind: "column", text: "", column: spec.slice("column:".length) };
  return { kind: "equal", text: "", column: "" };
}

function expectedSpec(kind: string, text: string, column: string): string {
  if (kind === "proportions") return `proportions:${text}`;
  if (kind === "counts") return `counts:${text}`;
  if (kind === "column") return `column:${column}`;
  return "";
}

function expectedForGof(
  spec: string,
  categories: number,
  columns: string[],
  rows: string[][],
  column: string,
  mode: "data" | "summary",
): number[] | undefined {
  const parsed = parseExpectedSpec(spec);
  if (parsed.kind === "equal") return undefined;
  if (parsed.kind === "proportions" || parsed.kind === "counts") {
    const values = parsed.text.split(",").map((part) => Number(part.trim()));
    if (values.length !== categories || values.some((v) => !Number.isFinite(v) || v < 0)) {
      throw new Error(parsed.kind === "counts"
        ? "Enter one expected count for each category."
        : "Enter one claimed proportion for each category.");
    }
    return values;
  }
  if (mode !== "data") throw new Error("A column of expected proportions needs a category column.");
  const categoryIndex = columns.indexOf(column);
  const expectedIndex = columns.indexOf(parsed.column);
  if (categoryIndex < 0 || expectedIndex < 0) throw new Error("Choose a column of expected proportions.");
  const found = new Map<string, number>();
  for (const row of rows) {
    const category = (row[categoryIndex] ?? "").trim();
    const value = Number((row[expectedIndex] ?? "").trim());
    if (!category || found.has(category)) continue;
    if (!Number.isFinite(value) || value < 0) throw new Error("Each category needs a numeric expected proportion.");
    found.set(category, value);
  }
  const values = [...found.values()];
  if (values.length !== categories) throw new Error("Each category needs a numeric expected proportion.");
  return values;
}

function hypothesisSymbol(proc: InferenceProc): string {
  if (proc === "one-prop") return "p";
  if (proc === "two-prop") return "p₁ − p₂";
  if (proc === "two-means") return "μ₁ − μ₂";
  if (proc === "paired") return "μ_d";
  return "μ";
}

function hypothesisNull(proc: InferenceProc, nullValue: string): string {
  if (proc === "two-prop" || proc === "two-means") return "0";
  return nullValue || "0";
}

function hypotheses(symbol: string, nullValue: number, alt: Alternative): string {
  const relation = alt === "less" ? "<" : alt === "greater" ? ">" : "≠";
  return `H₀: ${symbol} = ${nullValue}. Hₐ: ${symbol} ${relation} ${nullValue}.`;
}

function sampleSd(se: number, n: number): number {
  return se * Math.sqrt(n);
}

function propCard(
  title: string,
  test: ReturnType<typeof oneProportionTest>,
  ci: ReturnType<typeof oneProportionInterval>,
  variable: string,
  x: number,
  n: number,
  p0: number,
  alt: Alternative,
  alpha: number,
): InferenceCard {
  return {
    title,
    variable,
    hypotheses: hypotheses("p", p0, alt),
    sampleCaption: "Sample statistics",
    sampleColumns: ["n", "x", "p̂"],
    sampleRows: [[n, x, test.estimate]],
    testCaption: "One-proportion z test",
    testColumns: ["z", "P-value", "SE using p0"],
    testRows: [[test.statistic, test.pValue, test.se]],
    intervalCaption: `${ci.level * 100}% confidence interval for p`,
    intervalColumns: ["Lower", "Upper", "SE using p̂"],
    intervalRows: [[ci.lower, ci.upper, ci.se]],
    pValue: test.pValue,
    alpha,
    method: `${test.method}. ${ci.method}.`,
    gaise: "The test standard error uses p0. The Wald interval uses p̂. Check a random sample and at least about 10 successes and 10 failures.",
    curve: { family: "z", statistic: test.statistic, alternative: alt, pValue: test.pValue },
  };
}

function meanCard(
  title: string,
  variable: string,
  symbol: string,
  nullValue: number,
  alt: Alternative,
  test: { estimate: number; statistic: number; df?: number; pValue: number; se: number; n: number; method: string },
  ci: { level: number; lower: number; upper: number; method: string },
  alpha: number,
  gaise: string,
  sampleColumns: string[],
  sampleRows: Array<Array<string | number>>,
): InferenceCard {
  return {
    title,
    variable,
    hypotheses: hypotheses(symbol, nullValue, alt),
    sampleCaption: "Sample statistics",
    sampleColumns,
    sampleRows,
    testCaption: `${title} test`,
    testColumns: ["Statistic", "df", "P-value"],
    testRows: [[test.statistic, test.df ?? "—", test.pValue]],
    intervalCaption: `${ci.level * 100}% confidence interval`,
    intervalColumns: ["Lower", "Upper"],
    intervalRows: [[ci.lower, ci.upper]],
    pValue: test.pValue,
    alpha,
    method: `${test.method}. ${ci.method}.`,
    gaise,
    curve: { family: test.df == null ? "z" : "t", statistic: test.statistic, df: test.df, alternative: alt, pValue: test.pValue },
  };
}

function chiCard(
  title: string,
  variable: string,
  statistic: number,
  df: number,
  pValue: number,
  n: number,
  columns: string[],
  rows: Array<Array<string | number>>,
  alpha: number,
  warning?: string,
): InferenceCard {
  return {
    title,
    variable,
    hypotheses: "H₀: the two variables are independent. Hₐ: the two variables are associated.",
    sampleCaption: "Observed and expected counts",
    sampleColumns: columns,
    sampleRows: rows,
    testCaption: "Chi-square test of independence",
    testColumns: ["χ²", "df", "P-value", "n"],
    testRows: [[statistic, df, pValue, n]],
    pValue,
    alpha,
    method: warning ?? "All expected counts are at least 5.",
    gaise: "Check expected counts. A small expected count is a warning, not a silent failure. Association is not causation.",
    curve: { family: "chisq", statistic, df, alternative: "greater", pValue },
  };
}
