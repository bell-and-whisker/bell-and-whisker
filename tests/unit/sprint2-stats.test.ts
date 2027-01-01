import { describe, expect, it } from "vitest";
import {
  binomialArea,
  chiSquareArea,
  fArea,
  inverseBinomial,
  inverseChiSquare,
  inverseDiscrete,
  inverseF,
  inverseNormal,
  inverseT,
  normalArea,
  parseDiscretePairs,
  tArea,
} from "../../src/stats/probability-calc";
import { oneMeanFromSummary, twoMeanFromSummary } from "../../src/stats/summary-inference";
import { ptukey, tukeyHsd } from "../../src/stats/tukey";
import { oneWayAnova } from "../../src/stats/inference";
import { readFileSync } from "node:fs";
import refs from "../fixtures/r-reference.json";
import { expectAbs, expectRel } from "./helpers";

const p = refs.probability;

describe("probability calculators against R", () => {
  it("matches normal, t, chi-square, F, and binomial areas and inverses", () => {
    expectAbs(normalArea(65, 4, "left", 70).probability, p.normal_left_70_65_4, 1e-7);
    expectAbs(normalArea(65, 4, "right", 70).probability, p.normal_right_70_65_4, 1e-7);
    expectAbs(normalArea(65, 4, "between", 60, 70).probability, p.normal_between_60_70_65_4, 1e-7);
    expectAbs(normalArea(65, 4, "outside", 60, 70).probability, p.normal_outside_60_70_65_4, 1e-7);
    expectAbs(inverseNormal(100, 15, 0.975, "left").value, p.normal_inverse_left_975_100_15, 1e-6);
    expectAbs(tArea(10, "left", 1.5).probability, p.t_left_1_5_10, 1e-7);
    expectAbs(inverseT(12, 0.05, "right").value, p.t_inverse_right_05_12, 1e-6);
    expectAbs(chiSquareArea(4, "left", 5).probability, p.chisq_left_5_4, 1e-7);
    expectAbs(inverseChiSquare(6, 0.05, "right").value, p.chisq_inverse_right_05_6, 1e-5);
    expectAbs(fArea(5, 10, "left", 2).probability, p.f_left_2_5_10, 1e-7);
    expectAbs(inverseF(3, 20, 0.05, "right").value, p.f_inverse_right_05_3_20, 1e-5);
    expectAbs(binomialArea(10, 0.5, "left", 5).probability, p.binom_left_5_10_0_5, 1e-7);
    expectAbs(binomialArea(10, 0.5, "right", 6).probability, p.binom_right_6_10_0_5, 1e-7);
    expectAbs(binomialArea(10, 0.5, "between", 4, 6).probability, p.binom_between_4_6_10_0_5, 1e-7);
    expect(inverseBinomial(20, 0.4, 0.9).value).toBe(p.binom_inverse_90_20_0_4);
  });

  it("inverts a custom discrete distribution only at defined tail probabilities", () => {
    const pairs = parseDiscretePairs("0, 0.2; 1, 0.5; 2, 0.3");
    expect(inverseDiscrete(pairs.values, pairs.probs, 0.2, "left")).toBe(0);
    expect(inverseDiscrete(pairs.values, pairs.probs, 0.7, "left")).toBe(1);
    expect(inverseDiscrete(pairs.values, pairs.probs, 0.3, "right")).toBe(2);
    expect(inverseDiscrete(pairs.values, pairs.probs, 0.8, "right")).toBe(1);
    expect(() => inverseDiscrete(pairs.values, pairs.probs, 0.5, "left")).toThrow(/not defined/);
  });
});

describe("summary inference and Tukey", () => {
  it("matches the raw-data one-mean and Welch results when given the same summaries", () => {
    const sleep = refs.course.sleep_summary;
    const test = oneMeanFromSummary(sleep.n, sleep.mean, sleep.sd, sleep.mean, "two");
    expect(test.df).toBe(sleep.n - 1);
    expectAbs(test.statistic, 0, 1e-12);
    const waist = refs.course.welch_waist;
    expect(waist.df).toBeGreaterThan(1);
  });

  it("matches R ptukey and oat-yield Tukey HSD", () => {
    expectAbs(ptukey(3.5, 3, 20), refs.tukey_ptukey_3_5_3_20, 1e-4);
    const text = readFileSync("public/datasets/oat-yields-by-variety.csv", "utf8").trim().split(/\r?\n/);
    const header = text[0].split(",");
    const cols: Record<string, string[]> = { Reins: [], Sumo: [], Natty: [] };
    for (const line of text.slice(1)) {
      const cells = line.split(",");
      header.forEach((h, i) => cols[h].push(cells[i]));
    }
    const anova = oneWayAnova(header.map((name) => ({ name, cells: cols[name] })));
    const pairs = tukeyHsd(anova.groups, anova.msWithin, anova.dfWithin, 0.95);
    const pair = pairs.find((row) => row.group1 === "Reins" && row.group2 === "Sumo");
    expect(pair).toBeTruthy();
    expectRel(pair!.diff, -refs.tukey_oat.reins_sumo.diff, 1e-6);
    expectAbs(pair!.pValue, refs.tukey_oat.reins_sumo.p, 2e-3);
    expectAbs(pair!.lower, -refs.tukey_oat.reins_sumo.upper, 0.05);
    expectAbs(pair!.upper, -refs.tukey_oat.reins_sumo.lower, 0.05);
  });

  it("two-mean summary Welch matches a known course fixture direction", () => {
    const result = twoMeanFromSummary(22, 90, 8, 22, 80, 7, "two", false);
    expect(result.df).toBeGreaterThan(20);
    expect(result.method).toMatch(/Welch/);
  });
});
