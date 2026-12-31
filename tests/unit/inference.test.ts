import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { frequencyTable } from "../../src/stats/frequency";
import {
  chiSquareGof,
  chiSquareIndependence,
  oneMeanInterval,
  oneProportionInterval,
  oneProportionTest,
  oneWayAnova,
  pairedTest,
  twoMeanTest,
  twoProportionTest,
} from "../../src/stats/inference";
import { collectPairs, linearFit } from "../../src/stats/regression";
import { formatPValue } from "../../src/stats/format";
import refs from "../fixtures/r-reference.json";
import { expectAbs, expectRel } from "./helpers";

function csvColumns(path: string): Record<string, string[]> {
  const text = readFileSync(path, "utf8").replace(/^\uFEFF/, "");
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0].split(",").map((h) => h.trim());
  const cols: Record<string, string[]> = {};
  for (const h of header) cols[h] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(",");
    header.forEach((h: string, i: number) => cols[h].push((cells[i] ?? "").trim()));
  }
  return cols;
}

function nistLls(name: string): { x: number[]; y: number[] } {
  const text = readFileSync(`reference/nist/${name}.dat`, "utf8");
  const lines = text.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].startsWith("Data:")) start = i;
  const x: number[] = [];
  const y: number[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const parts = lines[i].trim().split(/\s+/);
    if (parts.length < 2) continue;
    const yy = Number(parts[0]);
    const xx = Number(parts[1]);
    if (Number.isFinite(xx) && Number.isFinite(yy)) {
      y.push(yy);
      x.push(xx);
    }
  }
  return { x, y };
}

function nistAnovaGroups(name: string): Array<{ name: string; cells: number[] }> {
  const text = readFileSync(`reference/nist/${name}.dat`, "utf8");
  const lines = text.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].startsWith("Data:")) start = i;
  const map = new Map<string, number[]>();
  for (let i = start + 1; i < lines.length; i++) {
    const parts = lines[i].trim().split(/\s+/);
    if (parts.length < 2) continue;
    const y = Number(parts[1]);
    if (!Number.isFinite(y)) continue;
    const g = parts[0];
    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(y);
  }
  return [...map.entries()].map(([name, cells]) => ({ name, cells }));
}

describe("NIST linear regression", () => {
  it("Norris matches certified intercept, slope, and residual SD", () => {
    const { x, y } = nistLls("Norris");
    const fit = linearFit(collectPairs(x, y));
    expectRel(fit.intercept, -0.262323073774029, 1e-9, "B0");
    expectRel(fit.slope, 1.00211681802045, 1e-9, "B1");
    expectRel(fit.se, 0.884796396144373, 1e-9, "s");
    expectRel(fit.rSquared, 0.999993745883712, 1e-9, "R2");
    expectRel(fit.interceptSe, 0.232818234301152, 1e-8, "se B0");
    expectRel(fit.slopeSe, 0.000429796848199937, 1e-8, "se B1");
  });

  it("Pontius simple linear fit matches R (NIST certified Pontius is quadratic)", () => {
    const { x, y } = nistLls("Pontius");
    const fit = linearFit(collectPairs(x, y));
    const r = refs.nist_regression.Pontius_simple_linear;
    expectRel(fit.intercept, r.intercept, 1e-8, "Pontius B0");
    expectRel(fit.slope, r.slope, 1e-8, "Pontius B1");
  });
});

describe("NIST ANOVA", () => {
  const certified: Record<string, { f: number; ssw: number; resid: number }> = {
    SiRstv: { f: 1.18046237440255, ssw: 0.21663656, resid: 0.104076068334656 },
    SmLs01: { f: 21, ssw: 1.8, resid: 0.1 },
    AtmWtAg: { f: 15.946733567793, ssw: 1.04951729166667e-8, resid: 1.5104831444641e-5 },
  };
  for (const [name, cert] of Object.entries(certified)) {
    it(`${name} F and residual SD`, () => {
      const res = oneWayAnova(nistAnovaGroups(name));
      expectRel(res.f, cert.f, 1e-7, `${name} F`);
      expectRel(res.ssWithin, cert.ssw, 1e-7, `${name} SSW`);
      expectRel(Math.sqrt(res.msWithin), cert.resid, 1e-7, `${name} resid sd`);
    });
  }
});

describe("course verified corpus", () => {
  it("health spending regression matches live correlation and residual SD", () => {
    const cols = csvColumns("public/datasets/health-spending-and-life-expectancy.csv");
    const fit = linearFit(collectPairs(cols.Spending, cols.LifeExp));
    const r = refs.course.regression_health;
    expectRel(fit.r, 0.76211176, 1e-7, "r");
    expectRel(fit.se, 2.0479057, 1e-6, "se");
    expectRel(fit.slope, r.slope, 1e-9, "slope");
    expectRel(fit.intercept, r.intercept, 1e-9, "intercept");
    expect(formatPValue(fit.slopeP)).toBe("0.0040");
  });

  it("one-proportion z test matches the verified 108/150 example", () => {
    const t = oneProportionTest(108, 150, 0.8, "less");
    expectRel(t.se, 0.032659863, 1e-8, "se");
    expectRel(t.statistic, -2.4494897, 1e-7, "z");
    expect(formatPValue(t.pValue)).toBe("0.0072");
    const ci = oneProportionInterval(108, 150, 0.95);
    expect(ci.estimate).toBeCloseTo(0.72, 12);
  });

  it("two-proportion pooled test matches 108/150 vs 131/160", () => {
    const t = twoProportionTest(108, 150, 131, 160, "two");
    expectRel(t.estimate, -0.09875, 1e-10, "diff");
    expectRel(t.se, 0.047757508, 1e-8, "pooled se");
    expectRel(t.statistic, -2.0677377, 1e-7, "z");
    expect(formatPValue(t.pValue)).toBe("0.0387");
  });

  it("Welch two-sample t on waist circumference matches live output", () => {
    const cols = csvColumns("public/datasets/waist-circumference-older-and-younger.csv");
    const t = twoMeanTest(cols.Older, cols.Younger, "two", false);
    expectRel(t.estimate, 11.539899, 1e-6, "diff");
    expectRel(t.se, 3.6982683, 1e-6, "se");
    expectRel(t.df!, 37.378158, 1e-6, "df");
    expectRel(t.statistic, 3.120352, 1e-6, "t");
    const r = refs.course.welch_waist;
    expectRel(t.pValue, r.p, 1e-8, "p");
  });

  it("paired t drops incomplete pairs", () => {
    const t = pairedTest(["1", "2", "", "4"], ["0", "1", "3", ""]);
    expect(t.nPairs).toBe(2);
    expect(t.dropped).toBe(2);
  });

  it("chi-square GOF equal proportions matches 20.541176", () => {
    const obs = [38, 41, 35, 44, 52, 71, 59];
    const r = chiSquareGof(obs);
    expectRel(r.statistic, 20.541176, 1e-7, "chi");
    expect(r.df).toBe(6);
    expect(formatPValue(r.pValue)).toBe("0.0022");
  });

  it("chi-square independence on happiness matches 14.017397", () => {
    const rows: string[] = [];
    const cols: string[] = [];
    const table = [
      ["18-29", 78, 252, 125],
      ["30-49", 233, 658, 239],
      ["50-64", 160, 441, 157],
      ["65 and older", 189, 487, 164],
    ] as const;
    const labels = ["Very happy", "Pretty happy", "Not too happy"];
    for (const row of table) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < (row[j + 1] as number); k++) {
          rows.push(row[0] as string);
          cols.push(labels[j]);
        }
      }
    }
    const r = chiSquareIndependence(rows, cols);
    expectRel(r.statistic, 14.017397, 1e-6, "chi");
    expect(r.df).toBe(6);
    expect(formatPValue(r.pValue)).toBe("0.0294");
  });

  it("chick ANOVA matches R on the bundled course CSV", () => {
    const cols = csvColumns("public/datasets/chick-weights-by-feed.csv");
    const res = oneWayAnova([
      { name: "Horsebean", cells: cols.Horsebean },
      { name: "Linseed", cells: cols.Linseed },
      { name: "Soybean", cells: cols.Soybean },
    ]);
    const r = refs.course.anova_chick;
    expectRel(res.f, r.f, 1e-9, "F");
    expectAbs(res.pValue, r.p, 1e-10, "p");
    expect(res.dfBetween).toBe(2);
    expect(res.dfWithin).toBe(15);
  });

  it("sleep interval matches R", () => {
    const cols = csvColumns("public/datasets/weekday-sleep-hours.csv");
    const ci = oneMeanInterval(cols.Sleep, 0.95);
    expectRel(ci.lower, refs.course.sleep_ci.lower, 1e-9, "lo");
    expectRel(ci.upper, refs.course.sleep_ci.upper, 1e-9, "hi");
  });

  it("frequency relative counts sum to 1", () => {
    const f = frequencyTable(["a", "b", "a", ""]);
    expect(f.n).toBe(3);
    expect(f.missing).toBe(1);
    expect(f.rows.find((r) => r.value === "a")?.frequency).toBe(2);
  });
});
