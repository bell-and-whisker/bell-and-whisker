import { describe, expect, it } from "vitest";
import { countsFromSummary, groupedFrequencyTable } from "../../src/stats/frequency";
import { simulateSampleProportions } from "../../src/stats/sampling-dist";
import { randomExponentialColumn, sampleMeanColumn } from "../../src/stats/transform";

describe("gap items 11 to 14", () => {
  it("bins numeric values from the chosen start and width", () => {
    const table = groupedFrequencyTable(["-0.5", "-0.3", "0.1", "0.1"], -0.6, 0.2);
    expect(table.rows.map((row) => row.frequency)).toEqual([1, 1, 0, 2]);
    expect(table.rows[0]?.value).toBe("[-0.6 to -0.4)");
    expect(table.n).toBe(4);
  });

  it("orders summary counts for a Pareto chart", () => {
    const chart = countsFromSummary(["B", "A", "C"], ["2", "5", "2"], true);
    expect(chart.labels).toEqual(["A", "B", "C"]);
    expect(chart.counts).toEqual([5, 2, 2]);
  });

  it("simulates sample proportions with a fixed seed", () => {
    const first = simulateSampleProportions(0.4, 30, 1000, 7);
    const second = simulateSampleProportions(0.4, 30, 1000, 7);
    expect(first.proportions).toEqual(second.proportions);
    expect(first.mean).toBeGreaterThan(0.3);
    expect(first.mean).toBeLessThan(0.5);
    expect(first.theoreticalSd).toBeCloseTo(Math.sqrt(0.4 * 0.6 / 30), 12);
  });

  it("draws exponential values and stores sample means", () => {
    const values = randomExponentialColumn(5, 2, 3).map(Number);
    expect(values.every((value) => value > 0)).toBe(true);
    let next = 0;
    const means = sampleMeanColumn(2, 2, () => {
      next += 1;
      return next;
    });
    expect(means.map(Number)).toEqual([1.5, 3.5]);
  });
});
