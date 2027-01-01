import { describe, expect, it } from "vitest";
import { computeColumn, randomSampleRows, recodeColumn, stackColumns, unstackColumns } from "../../src/stats/transform";
import { collectPairs, linearFit, residuals } from "../../src/stats/regression";

describe("workspace transforms", () => {
  it("evaluates combinations and repeats a seeded sample", () => {
    const values = computeColumn("comb(5, 2)", ["A"], [["1"], ["2"]]);
    expect(values).toEqual(["10", "10"]);
    const rows = [["a"], ["b"], ["c"], ["d"]];
    expect(randomSampleRows(rows, 2, 7)).toEqual(randomSampleRows(rows, 2, 7));
  });

  it("recodes, stacks, and unstacks columns", () => {
    expect(recodeColumn(["M", "F", "X"], "M=Male; F=Female")).toEqual(["Male", "Female", "X"]);
    const stacked = stackColumns(["A", "B"], [["1", "2"], ["3", "4"]], ["A", "B"]);
    expect(stacked.columns).toEqual(["Stacked group", "Stacked value"]);
    expect(stacked.rows).toEqual([["A", "1"], ["B", "2"], ["A", "3"], ["B", "4"]]);
    const wide = unstackColumns(stacked.columns, stacked.rows, 0, 1);
    expect(wide.columns).toEqual(["A", "B"]);
    expect(wide.rows).toEqual([["1", "2"], ["3", "4"]]);
  });

  it("matches residual signs from a simple line", () => {
    const pairs = collectPairs(["1", "2", "3", "4"], ["2", "2", "4", "5"]);
    const fit = linearFit(pairs);
    const res = residuals(pairs, fit);
    expect(res).toHaveLength(4);
    expect(res.reduce((s, v) => s + v, 0)).toBeCloseTo(0, 8);
    // R 4.x: resid(lm(c(2, 2, 4, 5) ~ c(1, 2, 3, 4)))
    expect(res[0]).toBeCloseTo(0.4, 8);
    expect(res[1]).toBeCloseTo(-0.7, 8);
    expect(res[2]).toBeCloseTo(0.2, 8);
    expect(res[3]).toBeCloseTo(0.1, 8);
  });
});
