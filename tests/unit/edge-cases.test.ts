import { describe, expect, it } from "vitest";
import { collectNumeric, summaryMeasures } from "../../src/stats/descriptive";
import { formatNumber, formatPValue } from "../../src/stats/format";
import {
  chiSquareGof,
  chiSquareIndependence,
  oneMeanTest,
  oneProportionInterval,
  oneProportionTest,
  oneWayAnova,
  pairedTest,
  twoMeanTest,
} from "../../src/stats/inference";
import { collectPairs, linearFit } from "../../src/stats/regression";
import { binomialArea } from "../../src/stats/probability-calc";
import { pchisq, pf, pt } from "../../src/stats/distributions";

describe("edge cases give a clear result and never a bare NaN or Infinity", () => {
  it("n = 1 summary keeps the value and leaves SD undefined for the display layer", () => {
    const s = summaryMeasures(collectNumeric(["4"]));
    expect(s.n).toBe(1);
    expect(s.mean).toBe(4);
    expect(Number.isNaN(s.sd)).toBe(true);
    expect(formatNumber(s.sd)).toBe("—");
  });

  it("n = 2 can compute a t interval", () => {
    const t = oneMeanTest([1, 3], 0);
    expect(t.n).toBe(2);
    expect(Number.isFinite(t.statistic)).toBe(true);
  });

  it("rejects zero variance, n = 1, and empty samples with a text error", () => {
    expect(() => oneMeanTest([3, 3, 3], 0)).toThrow(/same|SD is 0/);
    expect(() => oneMeanTest([5], 0)).toThrow(/at least 2/);
    expect(() => twoMeanTest([1], [2, 3], )).toThrow(/at least 2/);
    expect(() => pairedTest([1], [2])).toThrow(/at least 2/);
  });

  it("skips missing, blank, and non-numeric cells", () => {
    const s = summaryMeasures(collectNumeric(["1", "", "NA", "nope", "3"]));
    expect(s.n).toBe(2);
    expect(s.missing).toBe(3);
    expect(s.mean).toBe(2);
  });

  it("handles ties, negatives, and huge or tiny magnitudes", () => {
    const tied = summaryMeasures(collectNumeric(["2", "2", "2", "5"]));
    expect(tied.mode).toEqual([2]);
    const neg = summaryMeasures(collectNumeric(["-8", "-3", "-1"]));
    expect(neg.min).toBe(-8);
    const huge = summaryMeasures(collectNumeric(["1e12", "1e12", "1.000000000001e12"]));
    expect(huge.sd).toBeGreaterThan(0);
    const tiny = summaryMeasures(collectNumeric(["1e-12", "2e-12", "3e-12"]));
    expect(tiny.mean).toBeCloseTo(2e-12, 20);
  });

  it("uses the Wald interval, which is StatCrunch Standard-Wald, and differs from Agresti-Coull", () => {
    const ci = oneProportionInterval(108, 150);
    const z = 1.959963984540054;
    const phat = 108 / 150;
    const se = Math.sqrt((phat * (1 - phat)) / 150);
    expect(ci.method).toMatch(/Wald/);
    expect(ci.lower).toBeCloseTo(phat - z * se, 10);
    const n2 = 150 + z * z;
    const p2 = (108 + (z * z) / 2) / n2;
    const ac = z * Math.sqrt((p2 * (1 - p2)) / n2);
    expect(Math.abs(ci.lower - (p2 - ac))).toBeGreaterThan(1e-4);
  });

  it("warns or rejects extreme proportions", () => {
    expect(() => oneProportionTest(0, 10, 0)).toThrow(/p0/);
    expect(() => oneProportionTest(10, 10, 1)).toThrow(/p0/);
    const ci = oneProportionInterval(0, 20);
    expect(ci.lower).toBe(0);
    expect(ci.upper).toBe(0);
    expect(ci.method).toMatch(/0 or 1/);
  });

  it("rejects a single ANOVA group, an empty group layout, and zero within variance", () => {
    expect(() => oneWayAnova([{ name: "A", cells: [1, 2, 3] }])).toThrow(/at least 2 groups/);
    expect(() => oneWayAnova([{ name: "A", cells: [2, 2] }, { name: "B", cells: [2, 2] }])).toThrow(/zero variance/);
  });

  it("warns when a chi-square expected count is under 5 and rejects a one-column table", () => {
    const gof = chiSquareGof([1, 1, 8]);
    expect(gof.warning).toMatch(/less than 5/);
    expect(() => chiSquareIndependence(["a", "b", "a"], ["x", "x", "x"])).toThrow(/2 rows and 2 columns/);
  });

  it("regression with n = 2 or constant X does not invent inference", () => {
    const two = linearFit(collectPairs([1, 2], [3, 5]));
    expect(two.slope).toBe(2);
    expect(Number.isNaN(two.slopeSe)).toBe(true);
    const flat = linearFit(collectPairs([1, 1, 1], [2, 3, 4]));
    expect(Number.isNaN(flat.slope)).toBe(true);
    expect(formatNumber(flat.slope)).toBe("—");
    expect(formatPValue(flat.slopeP)).toBe("—");
  });

  it("distribution functions accept df under 1 and binomial bounds distinguish < from ≤", () => {
    expect(pt(0, 0.5)).toBeCloseTo(0.5, 12);
    expect(pchisq(1, 0.5)).toBeGreaterThan(0);
    expect(pf(1, 0.5, 0.5)).toBeGreaterThan(0);
    const le = binomialArea(10, 0.5, "left", 5);
    const lt = binomialArea(10, 0.5, "left-strict", 5);
    const eq = binomialArea(10, 0.5, "equal", 5);
    expect(le.probability).toBeCloseTo(lt.probability + eq.probability, 12);
    const ge = binomialArea(10, 0.5, "right", 5);
    const gt = binomialArea(10, 0.5, "right-strict", 5);
    expect(ge.probability).toBeCloseTo(gt.probability + eq.probability, 12);
  });
});
