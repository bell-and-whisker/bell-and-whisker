import { describe, expect, it } from "vitest";
import { meanMargin, meanSampleSize, proportionMargin, proportionSampleSize } from "../../src/stats/sample-size";

describe("sample size and margin of error", () => {
  it("matches textbook sample sizes and rounds up", () => {
    expect(meanSampleSize(1.3, 0.2, 0.99).sampleSize).toBe(281);
    expect(proportionSampleSize(0.5, 0.05, 0.98).sampleSize).toBe(542);
    expect(meanSampleSize(15, 3, 0.95).sampleSize).toBe(97);
  });

  it("computes the margin of error for a mean and a proportion", () => {
    expect(meanMargin(10, 100, 0.95).margin).toBeCloseTo(1.95996398454, 6);
    expect(proportionMargin(0.5, 100, 0.95).margin).toBeCloseTo(0.097998199227, 6);
  });
});
