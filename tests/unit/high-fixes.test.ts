import { describe, expect, it } from "vitest";
import { collectNumeric, ignoredTextNote } from "../../src/stats/descriptive";
import { frequencyTable } from "../../src/stats/frequency";
import { inverseNormal, inverseT } from "../../src/stats/probability-calc";

describe("high-severity consistency fixes", () => {
  it("counts trailing blanks the same way in summaries and frequency tables", () => {
    const cells = ["12", "15", "18", "", ""];
    expect(collectNumeric(cells).missing).toBe(0);
    expect(frequencyTable(cells).missing).toBe(0);
    expect(frequencyTable(cells).n).toBe(3);
  });

  it("names ignored non-numeric text", () => {
    const sample = collectNumeric(["10", "abc", "NA", "20"]);
    expect(sample.n).toBe(2);
    expect(sample.missing).toBe(2);
    expect(ignoredTextNote(sample)).toMatch(/abc/);
  });

  it("finds central normal and t bounds for a middle area", () => {
    const normal = inverseNormal(0, 1, 0.05, "two");
    expect(normal.low).toBeCloseTo(-1.95996, 4);
    expect(normal.high).toBeCloseTo(1.95996, 4);
    const t = inverseT(15, 0.05, "two");
    expect(t.low).toBeCloseTo(-2.13145, 4);
    expect(t.high).toBeCloseTo(2.13145, 4);
  });
});
