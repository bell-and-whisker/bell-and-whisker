import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tableFromText } from "../../src/data/csv";
import { collectNumeric, locatorPercentile, sortedCopy, summaryMeasures } from "../../src/stats/descriptive";
import {
  chiSquareGof,
  chiSquareIndependence,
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
  twoProportionInterval,
  twoProportionTest,
} from "../../src/stats/inference";
import { chiSquareIndependenceFromCounts } from "../../src/stats/summary-inference";
import { collectPairs, correlation, linearFit, meanResponseInterval, predictionInterval, slopeInterval } from "../../src/stats/regression";
import refs from "../fixtures/correctness-reference.json";
import { expectAbs, expectRel } from "./helpers";

function load(file: string) {
  return tableFromText(readFileSync(`public/datasets/${file}`, "utf8"));
}

function column(table: { columns: string[]; rows: string[][] }, name: string): string[] {
  const i = table.columns.indexOf(name);
  return table.rows.map((r) => r[i] ?? "");
}

const manifest = JSON.parse(readFileSync("public/datasets/manifest.json", "utf8")) as {
  datasets: Array<{ slug: string; file?: string | null; replacedBy?: string }>;
};

describe("every bundled dataset vs R", () => {
  for (const entry of manifest.datasets) {
    if (entry.replacedBy || !entry.file) continue;
    const fixture = (refs.datasets as unknown as Record<string, {
      columns: Record<string, {
        summary: { n: number; mean?: number; sd?: number | null; median?: number; q1?: number; q3?: number; min?: number; max?: number };
        t_mu0?: { statistic: number; df: number; p: number };
        t_ci?: { lower: number; upper: number };
        z_mu0_sigma1?: { statistic: number; p: number };
        z_ci_sigma1?: { lower: number; upper: number };
      }>;
      categories: Record<string, {
        one_prop?: { success: string; x: number; n: number; z: number; p: number; wald_lower: number; wald_upper: number };
        gof?: { statistic: number; df: number; p: number; n: number; small: boolean };
      }>;
      pairs: Record<string, {
        x: string; y: string; n: number; r: number; intercept: number; slope: number; slope_t: number; slope_p: number; residual_sd: number;
        slope_ci_lower: number; slope_ci_upper: number; xbar: number;
        mean_ci_lower: number; mean_ci_upper: number; pi_lower: number; pi_upper: number;
      }>;
      anova: null | { response: string; group: string; f: number; p: number; df_between: number; df_within: number };
      two_sample: null | {
        a: string; b: string;
        welch: { statistic: number; df: number; p: number; lower: number; upper: number };
        pooled: { statistic: number; df: number; p: number; lower: number; upper: number };
      };
      paired: null | { a: string; b: string; n: number; statistic: number; df: number; p: number; estimate: number; lower: number; upper: number };
      two_prop: null | { col1: string; col2: string; success1: string; success2: string; x1: number; n1: number; x2: number; n2: number; z: number; p: number; wald_lower: number; wald_upper: number };
      independence: null | { row: string; col: string; statistic: number; df: number; p: number; n: number; small: boolean; layout?: string };
    }>)[entry.slug];

    it(`${entry.slug} summary, t, z, regression, and ANOVA match R`, () => {
      expect(fixture, entry.slug).toBeTruthy();
      const table = load(entry.file!);
      for (const [name, ref] of Object.entries(fixture.columns)) {
        const cells = column(table, name);
        const sample = collectNumeric(cells);
        const s = summaryMeasures(sample);
        expect(s.n).toBe(ref.summary.n);
        if (ref.summary.n === 0) continue;
        expectRel(s.mean, ref.summary.mean!, 1e-9, `${entry.slug} ${name} mean`);
        const sorted = sortedCopy(sample.values);
        expectRel(locatorPercentile(sorted, 0.5), ref.summary.median!, 1e-12, `${entry.slug} ${name} median`);
        expectRel(locatorPercentile(sorted, 0.25), ref.summary.q1!, 1e-12, `${entry.slug} ${name} q1`);
        expectRel(locatorPercentile(sorted, 0.75), ref.summary.q3!, 1e-12, `${entry.slug} ${name} q3`);
        if (ref.summary.n >= 2 && ref.summary.sd != null) expectRel(s.sd, ref.summary.sd, 1e-8, `${entry.slug} ${name} sd`);
        if (ref.t_mu0) {
          const t = oneMeanTest(cells, 0);
          expectRel(t.statistic, ref.t_mu0.statistic, 1e-8, `${entry.slug} ${name} t`);
          expectAbs(t.pValue, ref.t_mu0.p, 1e-8, `${entry.slug} ${name} t p`);
          const ci = oneMeanInterval(cells);
          expectRel(ci.lower, ref.t_ci!.lower, 1e-8, `${entry.slug} ${name} ci lo`);
          expectRel(ci.upper, ref.t_ci!.upper, 1e-8, `${entry.slug} ${name} ci hi`);
        }
        if (ref.z_mu0_sigma1) {
          const z = oneMeanZTest(cells, 0, 1);
          expectRel(z.statistic, ref.z_mu0_sigma1.statistic, 1e-8, `${entry.slug} ${name} z`);
          expectAbs(z.pValue, ref.z_mu0_sigma1.p, 1e-8, `${entry.slug} ${name} z p`);
          const zci = oneMeanZInterval(cells, 1);
          expectRel(zci.lower, ref.z_ci_sigma1!.lower, 1e-8, `${entry.slug} ${name} z ci lo`);
          expectRel(zci.upper, ref.z_ci_sigma1!.upper, 1e-8, `${entry.slug} ${name} z ci hi`);
        }
      }
      for (const [name, ref] of Object.entries(fixture.categories ?? {})) {
        const cells = column(table, name);
        if (ref.one_prop) {
          const test = oneProportionTest(ref.one_prop.x, ref.one_prop.n, 0.5);
          expectRel(test.statistic, ref.one_prop.z, 1e-8, `${entry.slug} ${name} prop z`);
          expectAbs(test.pValue, ref.one_prop.p, 1e-8, `${entry.slug} ${name} prop p`);
          const ci = oneProportionInterval(ref.one_prop.x, ref.one_prop.n);
          expect(ci.method).toMatch(/Wald/);
          expectRel(ci.lower, ref.one_prop.wald_lower, 1e-8, `${entry.slug} ${name} wald lo`);
          expectRel(ci.upper, ref.one_prop.wald_upper, 1e-8, `${entry.slug} ${name} wald hi`);
        }
        if (ref.gof) {
          const counts = new Map<string, number>();
          for (const cell of cells) {
            const key = cell.trim();
            if (!key) continue;
            counts.set(key, (counts.get(key) ?? 0) + 1);
          }
          const gof = chiSquareGof([...counts.values()]);
          expectAbs(gof.statistic, ref.gof.statistic, 1e-6, `${entry.slug} ${name} gof`);
          expect(gof.df).toBe(ref.gof.df);
          expectAbs(gof.pValue, ref.gof.p, 1e-7, `${entry.slug} ${name} gof p`);
          if (ref.gof.small) expect(gof.warning).toMatch(/less than 5/);
          else expect(gof.warning).toBeUndefined();
        }
      }
      for (const ref of Object.values(fixture.pairs)) {
        const pairs = collectPairs(column(table, ref.x), column(table, ref.y));
        const fit = linearFit(pairs);
        expect(fit.n).toBe(ref.n);
        expectRel(correlation(pairs).r, ref.r, 1e-8, `${entry.slug} correlation`);
        expectRel(fit.r, ref.r, 1e-8, `${entry.slug} r`);
        expectRel(fit.intercept, ref.intercept, 1e-7, `${entry.slug} intercept`);
        expectRel(fit.slope, ref.slope, 1e-7, `${entry.slug} slope`);
        expectRel(fit.slopeT, ref.slope_t, 1e-7, `${entry.slug} slope t`);
        expectAbs(fit.slopeP, ref.slope_p, 1e-7, `${entry.slug} slope p`);
        expectRel(fit.se, ref.residual_sd, 1e-7, `${entry.slug} residual sd`);
        const sci = slopeInterval(fit);
        expectRel(sci.lower, ref.slope_ci_lower, 1e-6, `${entry.slug} slope ci lo`);
        expectRel(sci.upper, ref.slope_ci_upper, 1e-6, `${entry.slug} slope ci hi`);
        const mci = meanResponseInterval(fit, ref.xbar);
        expectRel(mci.lower, ref.mean_ci_lower, 1e-6, `${entry.slug} mean ci lo`);
        expectRel(mci.upper, ref.mean_ci_upper, 1e-6, `${entry.slug} mean ci hi`);
        const pi = predictionInterval(fit, ref.xbar);
        expectRel(pi.lower, ref.pi_lower, 1e-6, `${entry.slug} pi lo`);
        expectRel(pi.upper, ref.pi_upper, 1e-6, `${entry.slug} pi hi`);
      }
      if (fixture.two_sample) {
        const a = column(table, fixture.two_sample.a);
        const b = column(table, fixture.two_sample.b);
        for (const pooled of [false, true]) {
          const ref = pooled ? fixture.two_sample.pooled : fixture.two_sample.welch;
          const test = twoMeanTest(a, b, "two", pooled);
          const ci = twoMeanInterval(a, b, 0.95, pooled);
          const label = pooled ? "pooled" : "welch";
          expectRel(test.statistic, ref.statistic, 1e-7, `${entry.slug} ${label} t`);
          expectRel(test.df!, ref.df, 1e-7, `${entry.slug} ${label} df`);
          expectAbs(test.pValue, ref.p, 1e-7, `${entry.slug} ${label} p`);
          expectRel(ci.lower, ref.lower, 1e-6, `${entry.slug} ${label} ci lo`);
          expectRel(ci.upper, ref.upper, 1e-6, `${entry.slug} ${label} ci hi`);
        }
      }
      if (fixture.paired) {
        const a = column(table, fixture.paired.a);
        const b = column(table, fixture.paired.b);
        const test = pairedTest(a, b);
        const ci = pairedInterval(a, b);
        expect(test.n).toBe(fixture.paired.n);
        expectRel(test.statistic, fixture.paired.statistic, 1e-7, `${entry.slug} paired t`);
        expectAbs(test.pValue, fixture.paired.p, 1e-7, `${entry.slug} paired p`);
        expectRel(ci.lower, fixture.paired.lower, 1e-6, `${entry.slug} paired ci lo`);
        expectRel(ci.upper, fixture.paired.upper, 1e-6, `${entry.slug} paired ci hi`);
      }
      if (fixture.two_prop) {
        const ref = fixture.two_prop;
        const test = twoProportionTest(ref.x1, ref.n1, ref.x2, ref.n2);
        const ci = twoProportionInterval(ref.x1, ref.n1, ref.x2, ref.n2);
        expectRel(test.statistic, ref.z, 1e-8, `${entry.slug} two prop z`);
        expectAbs(test.pValue, ref.p, 1e-8, `${entry.slug} two prop p`);
        expectRel(ci.lower, ref.wald_lower, 1e-8, `${entry.slug} two prop ci lo`);
        expectRel(ci.upper, ref.wald_upper, 1e-8, `${entry.slug} two prop ci hi`);
      }
      if (fixture.independence) {
        const ref = fixture.independence;
        const result = ref.layout === "summary"
          ? chiSquareIndependenceFromCounts(table.rows.map((row) => ref.col.split(",").map((name) => Number(row[table.columns.indexOf(name)]))))
          : chiSquareIndependence(column(table, ref.row), column(table, ref.col));
        expectRel(result.statistic, ref.statistic, 1e-6, `${entry.slug} independence`);
        expect(result.df).toBe(ref.df);
        expectAbs(result.pValue, ref.p, 1e-5, `${entry.slug} independence p`);
        if (ref.small) expect(result.warning).toMatch(/less than 5/);
      }
      if (fixture.anova) {
        const groups = fixture.anova.response === "wide-columns"
          ? fixture.anova.group.split(",").map((name) => ({ name, cells: column(table, name) }))
          : (() => {
              const y = column(table, fixture.anova!.response);
              const g = column(table, fixture.anova!.group);
              const buckets = new Map<string, string[]>();
              for (let i = 0; i < y.length; i++) {
                const key = g[i]?.trim();
                if (!key) continue;
                const list = buckets.get(key) ?? [];
                list.push(y[i]);
                buckets.set(key, list);
              }
              return [...buckets.entries()].map(([name, cells]) => ({ name, cells }));
            })();
        const a = oneWayAnova(groups);
        expect(a.dfBetween).toBe(fixture.anova.df_between);
        expect(a.dfWithin).toBe(fixture.anova.df_within);
        expectRel(a.f, fixture.anova.f, 1e-7, `${entry.slug} anova F`);
        expectAbs(a.pValue, fixture.anova.p, 1e-7, `${entry.slug} anova p`);
      }
    });
  }
});
