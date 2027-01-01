import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contingencyFromSummary } from "../../src/stats/frequency";
import { chiSquareIndependenceFromCounts } from "../../src/stats/summary-inference";

function table(path: string) {
  const lines = readFileSync(path, "utf8").trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const rows = lines.slice(1).map((line) => line.split(","));
  return { header, rows };
}

describe("contingency tables from summary counts", () => {
  it("matches the insurance-by-region counts and chi-square", () => {
    const { rows } = table("public/datasets/lab-health-insurance-by-region.csv");
    const built = contingencyFromSummary(
      rows.map((row) => row[0]),
      ["Uninsured", "Insured"],
      [rows.map((row) => row[1]), rows.map((row) => row[2])],
    );
    expect(built.rowLabels).toEqual(["Northeast", "Midwest", "South", "West"]);
    expect(built.counts[0]).toEqual([2346, 54864]);
    expect(built.total).toBe(337880);
    // Expected Northeast uninsured = 57210 * 26721 / 337880.
    expect(built.expected[0][0]).toBeCloseTo((57210 * 26721) / 337880, 8);
    const test = chiSquareIndependenceFromCounts(built.counts);
    let chi = 0;
    for (let i = 0; i < built.counts.length; i++) {
      for (let j = 0; j < 2; j++) {
        const observed = built.counts[i][j];
        const expected = built.expected[i][j];
        chi += ((observed - expected) ** 2) / expected;
      }
    }
    expect(test.statistic).toBeCloseTo(chi, 8);
    expect(test.df).toBe(3);
    expect(test.statistic).toBeGreaterThan(0);
  });

  it("matches the insurance-by-nativity totals", () => {
    const { rows } = table("public/datasets/lab-health-insurance-by-nativity.csv");
    const built = contingencyFromSummary(
      rows.map((row) => row[0]),
      ["Uninsured", "Insured"],
      [rows.map((row) => row[1]), rows.map((row) => row[2])],
    );
    expect(built.counts).toEqual([
      [18278, 267322],
      [1986, 25224],
      [6453, 18657],
    ]);
    expect(built.total).toBe(18278 + 267322 + 1986 + 25224 + 6453 + 18657);
  });
});
