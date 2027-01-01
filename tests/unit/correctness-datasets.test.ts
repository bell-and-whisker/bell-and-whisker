import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tableFromText } from "../../src/data/csv";
import { collectNumeric, locatorPercentile, sortedCopy, summaryMeasures } from "../../src/stats/descriptive";
import { oneMeanInterval, oneMeanTest, oneMeanZTest, oneWayAnova } from "../../src/stats/inference";
import { collectPairs, linearFit } from "../../src/stats/regression";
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
      }>;
      pairs: Record<string, { x: string; y: string; n: number; r: number; intercept: number; slope: number; slope_p: number; residual_sd: number }>;
      anova: null | { response: string; group: string; f: number; p: number; df_between: number; df_within: number };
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
        }
      }
      for (const ref of Object.values(fixture.pairs)) {
        const fit = linearFit(collectPairs(column(table, ref.x), column(table, ref.y)));
        expect(fit.n).toBe(ref.n);
        expectRel(fit.r, ref.r, 1e-8, `${entry.slug} r`);
        expectRel(fit.intercept, ref.intercept, 1e-7, `${entry.slug} intercept`);
        expectRel(fit.slope, ref.slope, 1e-7, `${entry.slug} slope`);
        expectAbs(fit.slopeP, ref.slope_p, 1e-7, `${entry.slug} slope p`);
        expectRel(fit.se, ref.residual_sd, 1e-7, `${entry.slug} residual sd`);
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
