import { describe, expect, it } from "vitest";
import { formatDisplay, formatPValue, plainNumber } from "../../src/stats/format";
import { locatorPercentile, sortedCopy, summaryMeasures } from "../../src/stats/descriptive";

describe("course-style output", () => {
  it("keeps sample SD on n − 1 and textbook locator quartiles", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const summary = summaryMeasures({ values, n: values.length, missing: 0 });
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
    expect(summary.sd).toBeCloseTo(Math.sqrt(variance), 12);
    const sorted = sortedCopy(values);
    expect(summary.q1).toBe(locatorPercentile(sorted, 0.25));
    expect(summary.q3).toBe(locatorPercentile(sorted, 0.75));
  });

  it("formats unrounded values and plain copy without commas or units", () => {
    expect(formatDisplay(1 / 3, 4)).toBe("0.3333");
    expect(formatDisplay(1 / 3, -1)).toBe(String(1 / 3));
    expect(formatPValue(0.041666666, -1)).toBe(plainNumber(0.041666666));
    expect(plainNumber(1234.5)).toBe("1234.5");
    expect(plainNumber(1234.5)).not.toMatch(/,/);
  });
});
