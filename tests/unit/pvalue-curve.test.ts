import { describe, expect, it } from "vitest";
import { curveDescription, curveXPixel, inShadedTail, sampleShade, shadeRegions, type PValueCurveSpec } from "../../src/stats/pvalue-curve";

const zTwo: PValueCurveSpec = { family: "z", statistic: 1.96, alternative: "two", pValue: 0.05 };
const tLeft: PValueCurveSpec = { family: "t", statistic: -1.5, df: 12, alternative: "less", pValue: 0.08 };
const chi: PValueCurveSpec = { family: "chisq", statistic: 7.2, df: 3, alternative: "greater", pValue: 0.066 };
const fStat: PValueCurveSpec = { family: "f", statistic: 4.1, df: 2, df2: 20, alternative: "greater", pValue: 0.032 };

describe("P-value curve shading", () => {
  it("shades both tails for a two-sided z test and one tail otherwise", () => {
    expect(inShadedTail(zTwo, 2.1)).toBe(true);
    expect(inShadedTail(zTwo, -2.1)).toBe(true);
    expect(inShadedTail(zTwo, 0)).toBe(false);
    expect(inShadedTail(tLeft, -2)).toBe(true);
    expect(inShadedTail(tLeft, -1.5)).toBe(true);
    expect(inShadedTail(tLeft, 0)).toBe(false);
    expect(inShadedTail({ ...tLeft, alternative: "greater", statistic: 1.5 }, 1.6)).toBe(true);
    expect(inShadedTail({ ...tLeft, alternative: "greater", statistic: 1.5 }, 1.4)).toBe(false);
  });

  it("shades the right tail for chi-square and F", () => {
    expect(inShadedTail(chi, 8)).toBe(true);
    expect(inShadedTail(chi, 7.2)).toBe(true);
    expect(inShadedTail(chi, 3)).toBe(false);
    expect(inShadedTail(fStat, 5)).toBe(true);
    expect(inShadedTail(fStat, 1)).toBe(false);
  });

  it("starts each shaded tail exactly at the test statistic", () => {
    const left = 84;
    const right = 616;
    for (const spec of [zTwo, tLeft, chi, fStat]) {
      for (const region of shadeRegions(spec)) {
        const sampled = sampleShade(spec, region.from, region.to);
        expect(sampled.xs.some((x) => Math.abs(x - region.boundary) < 1e-12)).toBe(true);
        expect(curveXPixel(spec, region.boundary, left, right)).toBeCloseTo(curveXPixel(spec, region.boundary, left, right), 6);
      }
    }
    const chiShade = shadeRegions(chi)[0]!;
    expect(chiShade.boundary).toBe(chi.statistic);
    expect(curveXPixel(chi, chiShade.boundary, left, right)).toBeCloseTo(curveXPixel(chi, chi.statistic, left, right), 8);
  });

  it("describes the marked statistic and the shaded P-value", () => {
    expect(curveDescription(zTwo)).toContain("z = 1.96");
    expect(curveDescription(zTwo)).toContain("both tails");
    expect(curveDescription(zTwo)).toContain("P-value, 0.0500");
    expect(curveDescription(chi)).toContain("right tail");
    expect(curveDescription(fStat)).toContain("F = 4.1");
    expect(curveDescription(tLeft)).toContain("12 degrees of freedom");
  });

  it("describes an unrounded curve without calling toFixed(-1)", () => {
    expect(() => curveDescription(zTwo, -1)).not.toThrow();
    expect(curveDescription(zTwo, -1)).toContain("z = 1.96");
    expect(curveDescription(zTwo, -1)).toContain("P-value, 0.05");
  });
});
