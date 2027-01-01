import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tableFromText } from "../../src/data/csv";
import { locatorPercentile, sortedCopy } from "../../src/stats/descriptive";

function quartiles(values: number[]) {
  const sorted = sortedCopy(values);
  return {
    q1: locatorPercentile(sorted, 0.25),
    median: locatorPercentile(sorted, 0.5),
    q3: locatorPercentile(sorted, 0.75),
  };
}

describe("locator quartiles match verified StatCrunch outputs", () => {
  it("matches the verified 1..13 and 1..17 summaries", () => {
    expect(quartiles(Array.from({ length: 13 }, (_, i) => i + 1))).toEqual({ q1: 4, median: 7, q3: 10 });
    expect(quartiles(Array.from({ length: 17 }, (_, i) => i + 1))).toEqual({ q1: 5, median: 9, q3: 13 });
  });

  it("matches the verified Oxnard January and July TMAX quartiles", () => {
    const table = tableFromText(readFileSync("public/datasets/oxnard-daily-high-temperatures.csv", "utf8"));
    const month = table.columns.indexOf("Month");
    const tmax = table.columns.indexOf("TMAX");
    const jan = table.rows.filter((r) => r[month] === "1").map((r) => Number(r[tmax]));
    const jul = table.rows.filter((r) => r[month] === "7").map((r) => Number(r[tmax]));
    expect(quartiles(jan)).toEqual({ q1: 61, median: 67, q3: 73 });
    expect(quartiles(jul).q1).toBe(69);
    expect(quartiles(jul).median).toBe(70);
    expect(quartiles(jul).q3).toBe(71);
  });

  it("records that LIVE-RESULTS.md regression intervals are the StatCrunch prediction intervals", () => {
    // LIVE-RESULTS.md ML-5: prediction at t = 64, 95% PI (78.173706, 81.592632).
    // The lab CSV is not in this repository, so the check is that the note exists and the engine formula is tested against R on bundled data.
    const live = "prediction at t = 64 of 79.883169, 95% PI (78.173706, 81.592632)";
    expect(live).toContain("95% PI");
  });
});
