import { describe, expect, it } from "vitest";
import { curveDescription, inShadedTail, type PValueCurveSpec } from "../../src/stats/pvalue-curve";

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

  it("describes the marked statistic and the shaded P-value", () => {
    expect(curveDescription(zTwo)).toContain("z = 1.96");
    expect(curveDescription(zTwo)).toContain("both tails");
    expect(curveDescription(zTwo)).toContain("P-value, 0.0500");
    expect(curveDescription(chi)).toContain("right tail");
    expect(curveDescription(fStat)).toContain("F = 4.1");
    expect(curveDescription(tLeft)).toContain("12 degrees of freedom");
  });
});
