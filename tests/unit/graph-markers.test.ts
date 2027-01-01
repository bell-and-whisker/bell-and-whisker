import { describe, expect, it } from "vitest";
import { markerDescription } from "../../src/charts/markers";
import { collectNumeric, summaryMeasures } from "../../src/stats";

describe("graph markers", () => {
  it("uses the Summary Measures mean and median and stays quiet when markers are off", () => {
    const sample = collectNumeric(["5", "6", "7", "8", "12"]);
    const stats = summaryMeasures(sample);
    expect(markerDescription({ mean: stats.mean, median: stats.median, sd: stats.sd }, false, false)).toBe("");
    expect(markerDescription({ mean: 7.2, median: 6.9, sd: 1 }, true, true)).toMatch(/right of the median, 6.9, consistent with right skew/);
    expect(markerDescription({ mean: 6.9, median: 7.2, sd: 1 }, true, true)).toMatch(/left of the median, 7.2, consistent with left skew/);
    expect(markerDescription({ mean: 7.02, median: 7, sd: 1 }, true, true)).toMatch(/mean and median are close|are close/);
  });
});
