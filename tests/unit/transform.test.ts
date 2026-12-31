import { describe, expect, it } from "vitest";
import { computeColumn, randomSampleRows } from "../../src/stats/transform";

describe("workspace transforms", () => {
  it("evaluates combinations and repeats a seeded sample", () => {
    const values = computeColumn("comb(5, 2)", ["A"], [["1"], ["2"]]);
    expect(values).toEqual(["10", "10"]);
    const rows = [["a"], ["b"], ["c"], ["d"]];
    expect(randomSampleRows(rows, 2, 7)).toEqual(randomSampleRows(rows, 2, 7));
  });
});
