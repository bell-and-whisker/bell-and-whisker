import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canvasImportSummary, parseCanvasSurveyCsv, parseSurveyNumber } from "../../src/survey/canvas-analysis";

describe("Canvas survey import", () => {
  it("parses common numeric answers and rejects text", () => {
    expect(parseSurveyNumber("7")).toBe("7");
    expect(parseSurveyNumber("7.5 hrs")).toBe("7.5");
    expect(parseSurveyNumber("7,5")).toBe("7.5");
    expect(parseSurveyNumber("66 in")).toBe("66");
    expect(parseSurveyNumber("about eight")).toBeNull();
  });

  it("cleans a Classic Quizzes Student Analysis CSV with columns out of order", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-classic-student-analysis.csv", "utf8"));
    expect(result.source).toBe("classic");
    expect(result.columns).toEqual(["height_in", "sleep_hrs", "commute"]);
    expect(result.rows).toEqual([
      ["66", "7.5", "Drive"],
      ["70", "7.5", "Bus"],
      ["", "8", "Walk/Bike"],
    ]);
    expect(result.droppedBlank).toBe(1);
    expect(result.unparsedNumbers).toBe(1);
    expect(result.columns.join(" ")).not.toMatch(/name|sis|section|score/i);
    expect(canvasImportSummary(result)).toMatch(/Imported 3 responses/);
    expect(canvasImportSummary(result)).toMatch(/Dropped 1 blank row/);
    expect(canvasImportSummary(result)).toMatch(/Left 1 unreadable numeric value blank/);
  });

  it("cleans a New Quizzes Student Analysis CSV", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-student-analysis.csv", "utf8"));
    expect(result.source).toBe("new-quizzes");
    expect(result.columns).toEqual(["sleep_hrs", "commute"]);
    expect(result.rows).toEqual([
      ["7", "Drive"],
      ["6.5", "Bus"],
    ]);
    expect(JSON.stringify(result.rows)).not.toMatch(/Synthetic Student/);
  });
});
