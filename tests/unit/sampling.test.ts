import { describe, expect, it } from "vitest";
import { drawSamples } from "../../src/stats/sampling";
import { meanAndVariance } from "../../src/stats/descriptive";

const columns = ["id", "Sector", "Tuition"];
const rows = [
  ["1", "Public", "10"],
  ["2", "Private", "20"],
  ["3", "Public", "30"],
  ["4", "Public", "40"],
  ["5", "Private", "50"],
  ["6", "Public", "60"],
];

describe("random samples from loaded rows", () => {
  it("writes a seeded sample beside the original rows", () => {
    const drawn = drawSamples({ columns, rows, sampleColumns: [0, 2], size: 3, samples: 1, seed: 2027 });
    expect(drawn.columns).toEqual(["id", "Sector", "Tuition", "Sample(id)", "Sample(Tuition)"]);
    expect(drawn.rows.map((row) => row.slice(0, 3))).toEqual(rows);
    // Seed 2027 draws rows 6, 4, and 3, in that order.
    expect(drawn.rows.map((row) => [row[3], row[4]])).toEqual([
      ["6", "60"],
      ["4", "40"],
      ["3", "30"],
      ["", ""],
      ["", ""],
      ["", ""],
    ]);
    expect(drawSamples({ columns, rows, sampleColumns: [0, 2], size: 3, samples: 1, seed: 2027 }).rows).toEqual(drawn.rows);
  });

  it("samples only rows that match the Where condition", () => {
    const drawn = drawSamples({
      columns,
      rows,
      sampleColumns: [2],
      size: 2,
      samples: 1,
      seed: 2027,
      where: { column: 1, op: "eq", value: "Public" },
    });
    expect(drawn.eligible).toBe(4);
    expect(drawn.rows.map((row) => row[3])).toEqual(["60", "40", "", "", "", ""]);
    expect(drawn.rows.map((row) => row[1])).toEqual(rows.map((row) => row[1]));
  });

  it("stores one mean for each repeated sample", () => {
    const drawn = drawSamples({
      columns,
      rows,
      sampleColumns: [2],
      size: 2,
      samples: 4,
      seed: 2027,
      statistic: "mean",
      statisticColumn: 2,
      statisticName: "m2",
    });
    expect(drawn.columns.at(-1)).toBe("m2");
    // Seed 2027, four samples of size 2: means 50, 30, 35, and 30.
    expect(drawn.rows.map((row) => row[3])).toEqual(["50", "30", "35", "30", "", ""]);
    const tuition = rows.map((row) => Number(row[2]));
    expect(meanAndVariance(tuition).mean).toBe(35);
  });

  it("keeps every row when the sample size equals the table", () => {
    const drawn = drawSamples({ columns, rows, sampleColumns: [2], size: 6, samples: 1, seed: 11 });
    const sampled = drawn.rows.map((row) => row[3]).sort();
    expect(sampled).toEqual(["10", "20", "30", "40", "50", "60"]);
    expect(meanAndVariance(sampled.map(Number)).mean).toBe(35);
  });

  it("draws the weekday sleep sample for seed 2027", () => {
    const sleep = ["5", "10", "7.5", "5", "7", "8", "10", "7", "6.5", "8", "8", "8", "7", "10.5", "11"].map((value) => [value]);
    const drawn = drawSamples({ columns: ["Sleep"], rows: sleep, sampleColumns: [0], size: 5, samples: 1, seed: 2027 });
    expect(drawn.rows.map((row) => row[0])).toEqual(sleep.map((row) => row[0]));
    expect(drawn.rows.map((row) => row[1])).toEqual(["11", "6.5", "7", "7", "5", "", "", "", "", "", "", "", "", "", ""]);
  });

  it("stores the median and the sum of each sample", () => {
    const repeated = drawSamples({
      columns, rows, sampleColumns: [2], size: 3, samples: 2, seed: 2027,
      statistic: "median", statisticColumn: 2, statisticName: "med",
    });
    const sums = drawSamples({
      columns, rows, sampleColumns: [2], size: 3, samples: 2, seed: 2027,
      statistic: "sum", statisticColumn: 2, statisticName: "total",
    });
    // First sample is 60, 40, 30: median 40 and sum 130.
    // Second sample is 10, 30, 40: median 30 and sum 80.
    expect(repeated.rows.slice(0, 2).map((row) => row[3])).toEqual(["40", "30"]);
    expect(sums.rows.slice(0, 2).map((row) => row[3])).toEqual(["130", "80"]);
  });
});
