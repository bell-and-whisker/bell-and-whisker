import { describe, expect, it } from "vitest";
import { decodeWhere, encodeWhere, rowsMatching } from "../../src/stats/where";
import { collectNumeric, summaryMeasures } from "../../src/stats/descriptive";

const columns = ["Year", "Rent"];
const rows = [
  ["1995", "700"],
  ["2016", "900"],
  ["2020", "750"],
  ["2026", "1200"],
];

describe("Where conditions", () => {
  it("keeps rows that match one condition and leaves the source rows alone", () => {
    const kept = rowsMatching(columns, rows, { first: { column: "Rent", op: "lt", value: "800" } });
    expect(kept).toEqual([["1995", "700"], ["2020", "750"]]);
    expect(rows).toHaveLength(4);
    expect(summaryMeasures(collectNumeric(kept.map((row) => row[1]))).mean).toBe(725);
  });

  it("applies and and or across two conditions", () => {
    const both = rowsMatching(columns, rows, {
      first: { column: "Year", op: "ge", value: "2016" },
      join: "and",
      second: { column: "Year", op: "le", value: "2025" },
    });
    expect(both.map((row) => row[0])).toEqual(["2016", "2020"]);
    const either = rowsMatching(columns, rows, {
      first: { column: "Year", op: "lt", value: "1996" },
      join: "or",
      second: { column: "Rent", op: "gt", value: "1000" },
    });
    expect(either.map((row) => row[0])).toEqual(["1995", "2026"]);
  });

  it("round-trips a Where specification", () => {
    const where = {
      first: { column: "Year", op: "ge" as const, value: "2016" },
      join: "and" as const,
      second: { column: "Year", op: "le" as const, value: "2025" },
    };
    expect(decodeWhere(encodeWhere(where))).toEqual(where);
  });
});
