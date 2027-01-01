import { describe, expect, it } from "vitest";
import { tableFromText } from "../../src/data/csv";
import { parseInlineData } from "../../src/data/url";

describe("CSV import", () => {
  it("detects headers and quoted commas", () => {
    const t = tableFromText('Name,Score\n"Lee, A",12\n"Ng, B",15\n');
    expect(t.headerDetected).toBe(true);
    expect(t.columns).toEqual(["Name", "Score"]);
    expect(t.rows[0]).toEqual(["Lee, A", "12"]);
  });

  it("treats an all-numeric first row as data", () => {
    const t = tableFromText("1,2\n3,4\n");
    expect(t.headerDetected).toBe(false);
    expect(t.columns).toEqual(["Column 1", "Column 2"]);
    expect(t.rows).toHaveLength(2);
  });

  it("rejects an unclosed quote", () => {
    expect(() => tableFromText('a,b\n"oops,1\n')).toThrow(/closing quote/);
  });
});

describe("inline URL data", () => {
  it("parses ?data= and ?cols=", () => {
    expect(parseInlineData({ data: "12,15,9", name: "Weights" })).toEqual({
      columns: ["Weights"],
      rows: [["12"], ["15"], ["9"]],
    });
    expect(parseInlineData({ cols: "Hours:1,2,3|Score:65,70,78" })).toEqual({
      columns: ["Hours", "Score"],
      rows: [["1", "65"], ["2", "70"], ["3", "78"]],
    });
    expect(parseInlineData({ data: "weekday-sleep-hours" })).toBeNull();
    expect(parseInlineData({ data: "v1.cols.Hours:1,2" })).toBeNull();
  });
});
