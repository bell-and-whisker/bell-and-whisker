import { describe, expect, it } from "vitest";
import { chiSquareGof } from "../../src/stats/inference";
import { computeInference } from "../../src/ui/InferencePanel";

const recipe = {
  proc: "gof" as const,
  mode: "summary" as const,
  column: "",
  column2: "",
  group: "proportions:0.2, 0.3, 0.5",
  success: "",
  alt: "two" as const,
  level: "0.95",
  nullValue: "0",
  pooled: false,
  useZ: false,
  sigma: "1",
  sigma2: "1",
  tukey: false,
  alpha: "0.05",
  summary: "10, 20, 30",
};

describe("goodness-of-fit with claimed proportions", () => {
  it("matches the chi-square statistic for proportions 0.2, 0.3, and 0.5", () => {
    // Observed 10, 20, 30 and n = 60. Expected counts are 12, 18, and 30.
    // χ² = (10-12)²/12 + (20-18)²/18 + 0 = 1/3 + 2/9 = 5/9.
    const result = chiSquareGof([10, 20, 30], [0.2, 0.3, 0.5]);
    expect(result.expected).toEqual([12, 18, 30]);
    expect(result.statistic).toBeCloseTo(5 / 9, 10);
    expect(result.df).toBe(2);
  });

  it("uses equal proportions when no claimed proportions are given", () => {
    const equal = chiSquareGof([10, 20, 30]);
    expect(equal.expected).toEqual([20, 20, 20]);
  });

  it("reads claimed proportions from the goodness-of-fit recipe", () => {
    const card = computeInference(recipe, [], [], []);
    expect(card.testRows[0][0]).toBeCloseTo(5 / 9, 10);
    expect(card.sampleRows.map((row) => row[2])).toEqual([12, 18, 30]);
  });
});
