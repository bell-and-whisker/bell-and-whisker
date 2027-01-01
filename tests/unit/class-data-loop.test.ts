import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCanvasSurveyCsv } from "../../src/survey/canvas-analysis";
import { mergeSmallCategories } from "../../src/survey/k-anonymity";
import { contingencyTable } from "../../src/stats/frequency";

describe("class data loop", () => {
  it("turns the synthetic 31-question export into a name-free table and drops essays", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-31.csv", "utf8"));
    expect(result.responses).toBe(30);
    expect(result.columns).toHaveLength(31);
    expect(result.columns.filter((column) => column.type === "choice")).toHaveLength(11);
    expect(result.columns.filter((column) => column.type === "number")).toHaveLength(17);
    expect(result.columns.filter((column) => column.type === "text").map((column) => column.name)).toEqual(["question_16", "question_17", "question_19"]);
    const names = result.columns.map((column) => column.name).join(" ");
    expect(names).not.toMatch(/\b(name|id|sis|email|section)\b/i);
    const kept = result.columns.map((column, index) => ({ column, index })).filter((item) => item.column.type !== "text");
    expect(kept).toHaveLength(28);
    const cleaned = result.rows.map((row) => kept.map((item) => row[item.index] ?? ""));
    expect(JSON.stringify(cleaned)).not.toMatch(/Fake Student|example\.edu/);
  });

  it("merges categories under 5 and flags a crosstab cell under 5", () => {
    const columns = ["commute", "campus"];
    const rows = [
      ...Array.from({ length: 6 }, () => ["Bus", "Main"]),
      ...Array.from({ length: 6 }, () => ["Walk", "Main"]),
      ["Drive", "Main"],
    ];
    const merged = mergeSmallCategories(columns, rows, [true, true]);
    expect(merged.filter((row) => row[0] === "Drive")).toHaveLength(0);
    expect(merged.filter((row) => row[0] === "Other")).toHaveLength(1);
    const table = contingencyTable(rows.map((row) => row[0]), rows.map((row) => row[1]));
    expect(table.counts.some((row) => row.some((count) => count > 0 && count < 5))).toBe(true);
  });
});
