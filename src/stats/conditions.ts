import { formatDisplay } from "../format/number";
import { boxplotStats, collectNumeric, meanAndVariance, type NumericSample } from "./descriptive";
import { hypothesizedMatchesSample, nullMatchWarning } from "./null-match";

export interface ConditionItem {
  id: string;
  tone: "ok" | "warn" | "ask";
  text: string;
}

export interface ConditionContext {
  proc: string;
  mode: "data" | "summary";
  column: string;
  column2: string;
  group: string;
  success: string;
  nullValue: string;
  summary: string;
  columns: string[];
  rows: string[][];
  layout?: "columns" | "stacked";
  group1?: string;
  group2?: string;
}

export function splitStacked(
  columns: string[],
  rows: string[][],
  valueColumn: string,
  groupColumn: string,
  group1?: string,
  group2?: string,
): { group1: string; group2: string; sample1: string[]; sample2: string[] } {
  const valueIndex = columns.indexOf(valueColumn);
  const groupIndex = columns.indexOf(groupColumn);
  if (valueIndex < 0 || groupIndex < 0) throw new Error("Choose a value column and a group column.");
  const labels: string[] = [];
  for (const row of rows) {
    const label = (row[groupIndex] ?? "").trim();
    if (label && !labels.includes(label)) labels.push(label);
  }
  const first = (group1 ?? "").trim() || labels[0] || "";
  const second = (group2 ?? "").trim() || labels.find((label) => label !== first) || "";
  if (!first || !second || first === second) throw new Error("Choose two different groups.");
  const sample1: string[] = [];
  const sample2: string[] = [];
  for (const row of rows) {
    const label = (row[groupIndex] ?? "").trim();
    const value = row[valueIndex] ?? "";
    if (label === first) sample1.push(value);
    else if (label === second) sample2.push(value);
  }
  if (sample1.length === 0 || sample2.length === 0) throw new Error("Each group needs at least one row.");
  return { group1: first, group2: second, sample1, sample2 };
}

function cells(columns: string[], rows: string[][], name: string): string[] {
  const index = columns.indexOf(name);
  return index < 0 ? [] : rows.map((row) => row[index] ?? "");
}

function successes(values: string[], success: string): { x: number; n: number } {
  let x = 0;
  let n = 0;
  for (const value of values) {
    const text = value.trim();
    if (!text) continue;
    n += 1;
    if (text === success) x += 1;
  }
  return { x, n };
}

function countNote(label: string, successesCount: number, failures: number): ConditionItem {
  const ok = successesCount >= 10 && failures >= 10;
  return {
    id: `counts-${label}`,
    tone: ok ? "ok" : "warn",
    text: ok
      ? `${label}: ${successesCount} successes and ${failures} failures, both at least 10.`
      : `${label}: ${successesCount} successes and ${failures} failures. The usual check wants at least 10 successes and 10 failures. The result is still shown.`,
  };
}

function normalNote(label: string, values: number[] | null, n: number): ConditionItem[] {
  const items: ConditionItem[] = [];
  if (n >= 30) {
    items.push({ id: `n-${label}`, tone: "ok", text: `${label}: n = ${n}, which is at least 30.` });
  } else {
    items.push({
      id: `n-${label}`,
      tone: "warn",
      text: `${label}: n = ${n}, which is under 30. Check a normal probability plot and look for outliers before relying on the t or z result. The result is still shown.`,
    });
  }
  if (values && n > 0 && n < 30) {
    const sample: NumericSample = { values, n: values.length, missing: 0, ignoredText: [] };
    const outliers = boxplotStats(sample).outliers;
    items.push({
      id: `out-${label}`,
      tone: outliers.length ? "warn" : "ok",
      text: outliers.length
        ? `${label}: ${outliers.length} value${outliers.length === 1 ? "" : "s"} sit outside the 1.5 IQR fences.`
        : `${label}: no values sit outside the 1.5 IQR fences.`,
    });
  }
  return items;
}

export function assessConditions(ctx: ConditionContext, method = ""): ConditionItem[] {
  const items: ConditionItem[] = [{
    id: "random",
    tone: "ask",
    text: "Independence: confirm the sample is random, or that treatments were randomly assigned. This is a reminder, not a calculation.",
  }];

  if (ctx.proc === "one-prop") {
    let x: number;
    let n: number;
    let p0 = Number(ctx.nullValue);
    if (ctx.mode === "summary") {
      const [xs, ns, p0s] = ctx.summary.split(",").map((part) => Number(part.trim()));
      x = xs; n = ns;
      if (Number.isFinite(p0s)) p0 = p0s;
    } else {
      const counted = successes(cells(ctx.columns, ctx.rows, ctx.column), ctx.success);
      x = counted.x; n = counted.n;
    }
    if (n > 0 && Number.isFinite(p0)) {
      const need = Math.min(n * p0, n * (1 - p0));
      items.push({
        id: "np",
        tone: n * p0 >= 10 && n * (1 - p0) >= 10 ? "ok" : "warn",
        text: n * p0 >= 10 && n * (1 - p0) >= 10
          ? `np₀ = ${formatDisplay(n * p0, 2)} and n(1 − p₀) = ${formatDisplay(n * (1 - p0), 2)}, both at least 10.`
          : `np₀ = ${formatDisplay(n * p0, 2)} and n(1 − p₀) = ${formatDisplay(n * (1 - p0), 2)}. The usual check wants both at least 10. The smaller value is ${formatDisplay(need, 2)}. The result is still shown.`,
      });
      items.push(countNote("Sample", x, n - x));
      const phat = x / n;
      const entered = ctx.mode === "summary" ? String(p0) : ctx.nullValue;
      if (hypothesizedMatchesSample(entered, phat, true) || hypothesizedMatchesSample(ctx.nullValue, phat, true)) {
        items.push({ id: "null-match", tone: "warn", text: nullMatchWarning(ctx.nullValue || entered, phat, "proportion") });
      }
    }
  }

  if (ctx.proc === "two-prop") {
    const pairs = ctx.mode === "summary"
      ? ctx.summary.split(",").map((part) => Number(part.trim()))
      : null;
    const stacked = ctx.layout === "stacked" && ctx.mode === "data"
      ? splitStacked(ctx.columns, ctx.rows, ctx.column, ctx.group, ctx.group1, ctx.group2)
      : null;
    const a = pairs ? { x: pairs[0], n: pairs[1] } : successes(stacked ? stacked.sample1 : cells(ctx.columns, ctx.rows, ctx.column), ctx.success);
    const b = pairs ? { x: pairs[2], n: pairs[3] } : successes(stacked ? stacked.sample2 : cells(ctx.columns, ctx.rows, ctx.column2), ctx.success);
    if (a.n > 0) items.push(countNote("Sample 1", a.x, a.n - a.x));
    if (b.n > 0) items.push(countNote("Sample 2", b.x, b.n - b.x));
  }

  if (ctx.proc === "one-mean" || ctx.proc === "paired") {
    let n = 0;
    let values: number[] | null = null;
    let mean = NaN;
    if (ctx.mode === "summary") {
      const parts = ctx.summary.split(",").map((part) => Number(part.trim()));
      n = parts[0];
      mean = parts[1];
    } else if (ctx.proc === "paired") {
      const left = cells(ctx.columns, ctx.rows, ctx.column);
      const right = cells(ctx.columns, ctx.rows, ctx.column2);
      values = [];
      for (let i = 0; i < Math.min(left.length, right.length); i++) {
        const a = Number(left[i]);
        const b = Number(right[i]);
        if (left[i].trim() && right[i].trim() && Number.isFinite(a) && Number.isFinite(b)) values.push(a - b);
      }
      n = values.length;
      mean = n ? values.reduce((sum, value) => sum + value, 0) / n : NaN;
    } else {
      const sample = collectNumeric(cells(ctx.columns, ctx.rows, ctx.column));
      values = sample.values;
      n = sample.n;
      mean = n ? meanAndVariance(sample.values).mean : NaN;
    }
    if (n > 0) items.push(...normalNote(ctx.proc === "paired" ? "Differences" : "Sample", values, n));
    if (ctx.proc === "one-mean" && Number.isFinite(mean) && hypothesizedMatchesSample(ctx.nullValue, mean)) {
      items.push({ id: "null-match", tone: "warn", text: nullMatchWarning(ctx.nullValue, mean, "mean") });
    }
  }

  if (ctx.proc === "two-means" && ctx.mode === "data") {
    const stacked = ctx.layout === "stacked"
      ? splitStacked(ctx.columns, ctx.rows, ctx.column, ctx.group, ctx.group1, ctx.group2)
      : null;
    const samples = stacked
      ? [["Sample 1", stacked.sample1], ["Sample 2", stacked.sample2]] as const
      : [["Sample 1", cells(ctx.columns, ctx.rows, ctx.column)], ["Sample 2", cells(ctx.columns, ctx.rows, ctx.column2)]] as const;
    for (const [label, values] of samples) {
      const sample = collectNumeric(values);
      if (sample.n > 0) items.push(...normalNote(label, sample.values, sample.n));
    }
  }

  if (ctx.proc === "gof" || ctx.proc === "independence") {
    const small = /less than 5|under 5|below 5/i.test(method);
    items.push({
      id: "expected",
      tone: small ? "warn" : "ok",
      text: small
        ? "At least one expected count is under 5. That is a warning, and the result is still shown."
        : "Expected counts: the usual check wants every expected count to be at least 5.",
    });
  }

  if (ctx.proc === "anova") {
    const sds = anovaSds(ctx);
    if (sds.length >= 2) {
      const ratio = Math.max(...sds) / Math.min(...sds);
      const ok = Number.isFinite(ratio) && ratio <= 2;
      items.push({
        id: "anova-sd",
        tone: ok ? "ok" : "warn",
        text: ok
          ? `Equal-SD rule of thumb: the largest group SD is ${formatDisplay(ratio, 2)} times the smallest, which is at most 2.`
          : `Equal-SD rule of thumb: the largest group SD is ${formatDisplay(ratio, 2)} times the smallest, which is more than 2. The result is still shown.`,
      });
    } else {
      items.push({
        id: "anova-sd",
        tone: "ask",
        text: "Equal spread: a common rule of thumb is that the largest group SD should be no more than twice the smallest. The result is still shown.",
      });
    }
  }

  return items;
}

function anovaSds(ctx: ConditionContext): number[] {
  if (ctx.mode === "summary") {
    return ctx.summary.split(";").map((part) => Number(part.split(",")[2])).filter((sd) => Number.isFinite(sd) && sd > 0);
  }
  const response = cells(ctx.columns, ctx.rows, ctx.column);
  const labels = cells(ctx.columns, ctx.rows, ctx.group);
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < Math.min(response.length, labels.length); i++) {
    const group = labels[i].trim();
    const value = Number(response[i]);
    if (!group || !response[i].trim() || !Number.isFinite(value)) continue;
    const list = buckets.get(group) ?? [];
    list.push(value);
    buckets.set(group, list);
  }
  return [...buckets.values()].map((values) => Math.sqrt(meanAndVariance(values).variance)).filter((sd) => sd > 0);
}

export function sampleStatisticForNullCheck(ctx: ConditionContext): { sample: number; kind: "proportion" | "mean"; entered: string } | null {
  if (ctx.proc === "one-prop") {
    let x: number;
    let n: number;
    let entered = ctx.nullValue;
    if (ctx.mode === "summary") {
      const [xs, ns, p0s] = ctx.summary.split(",").map((part) => Number(part.trim()));
      x = xs; n = ns;
      if (Number.isFinite(p0s)) entered = String(p0s);
    } else {
      const counted = successes(cells(ctx.columns, ctx.rows, ctx.column), ctx.success);
      x = counted.x; n = counted.n;
    }
    if (!(n > 0) || !Number.isFinite(x)) return null;
    return { sample: x / n, kind: "proportion", entered };
  }
  if (ctx.proc === "one-mean") {
    if (ctx.mode === "summary") {
      const mean = Number(ctx.summary.split(",")[1]);
      if (!Number.isFinite(mean)) return null;
      return { sample: mean, kind: "mean", entered: ctx.nullValue };
    }
    const sample = collectNumeric(cells(ctx.columns, ctx.rows, ctx.column));
    if (sample.n === 0) return null;
    return { sample: meanAndVariance(sample.values).mean, kind: "mean", entered: ctx.nullValue };
  }
  return null;
}
