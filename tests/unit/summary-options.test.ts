import { describe, expect, it } from "vitest";
import { collectNumeric, summaryMeasures } from "../../src/stats/descriptive";

describe("summary measure options", () => {
  it("matches variance, range, sum, mode, and CV on 1, 2, 2, 3", () => {
    const s = summaryMeasures(collectNumeric([1, 2, 2, 3]));
    // Sample variance uses n − 1: ((1-2)^2 + 0 + 0 + (3-2)^2) / 3 = 2/3.
    expect(s.variance).toBeCloseTo(2 / 3, 10);
    expect(s.range).toBe(2);
    expect(s.sum).toBe(8);
    expect(s.mode).toEqual([2]);
    expect(s.mean).toBe(2);
    // CV = SD / |mean| * 100.
    expect(s.cv).toBeCloseTo((Math.sqrt(2 / 3) / 2) * 100, 10);
  });

  it("reports no mode when every value appears once, and no CV when the mean is 0", () => {
    expect(summaryMeasures(collectNumeric([1, 2, 3])).mode).toBe("none");
    expect(summaryMeasures(collectNumeric([-1, 1])).cv).toBeNaN();
  });
});
