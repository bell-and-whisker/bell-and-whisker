import { describe, expect, it } from "vitest";
import { binomialColumn, discreteUniformColumn } from "../../src/stats/simulate-counts";

describe("binomial and discrete uniform columns", () => {
  it("repeats the lab binomial counts for seed 12641", () => {
    // n = 20, p = 0.2496, seed 12641. The first eight counts are 5, 3, 6, 4, 3, 4, 5, 5.
    expect(binomialColumn(8, 20, 0.2496, 12641)).toEqual(["5", "3", "6", "4", "3", "4", "5", "5"]);
    expect(binomialColumn(8, 20, 0.2496, 12641)).toEqual(binomialColumn(8, 20, 0.2496, 12641));
  });

  it("returns only 0 or only n at the probability boundaries", () => {
    expect(binomialColumn(6, 20, 0, 3)).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(binomialColumn(6, 20, 1, 3)).toEqual(["20", "20", "20", "20", "20", "20"]);
    const values = binomialColumn(2000, 20, 0.2496, 12641).map(Number);
    expect(values.every((v) => Number.isInteger(v) && v >= 0 && v <= 20)).toBe(true);
    expect(values.reduce((s, v) => s + v, 0) / values.length).toBeCloseTo(4.936, 10);
  });

  it("draws discrete uniform integers inside the chosen limits", () => {
    // Seed 2027, minimum 1, maximum 6: 6, 4, 2, 3, 3, 3, 5, 4.
    expect(discreteUniformColumn(8, 1, 6, 2027)).toEqual(["6", "4", "2", "3", "3", "3", "5", "4"]);
    expect(discreteUniformColumn(5, 4, 4, 9)).toEqual(["4", "4", "4", "4", "4"]);
    const values = discreteUniformColumn(200, 1, 6, 2027).map(Number);
    expect(values.every((v) => Number.isInteger(v) && v >= 1 && v <= 6)).toBe(true);
    expect(new Set(values).size).toBe(6);
  });
});
