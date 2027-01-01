import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canvasImportSummary, canvasPrivacyFlags, parseCanvasSurveyCsv, parseSurveyNumber, shortColumnName } from "../../src/survey/canvas-analysis";
import { mergeSmallCategories, suppressSmallCategories } from "../../src/survey/k-anonymity";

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
    expect(result.columns.map((column) => column.name)).toEqual(["height_in", "sleep_hrs", "commute"]);
    expect(result.rows).toEqual([
      ["66", "7.5", "Drive"],
      ["70", "7.5", "Bus"],
      ["", "8", "Walk/Bike"],
    ]);
    expect(result.droppedBlank).toBe(1);
    expect(result.unparsedNumbers).toBe(1);
    expect(result.columns.map((column) => column.name).join(" ")).not.toMatch(/name|sis|section|score/i);
    expect(canvasImportSummary(result)).toMatch(/Imported 3 responses/);
    expect(canvasImportSummary(result)).toMatch(/Dropped 1 blank row/);
    expect(canvasImportSummary(result)).toMatch(/Left 1 unreadable numeric value blank/);
  });

  it("cleans a New Quizzes Student Analysis CSV", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-student-analysis.csv", "utf8"));
    expect(result.source).toBe("new-quizzes");
    expect(result.columns.map((column) => column.name)).toEqual(["sleep_hrs", "commute"]);
    expect(result.rows).toEqual([
      ["7", "Drive"],
      ["6.5", "Bus"],
    ]);
    expect(JSON.stringify(result.rows)).not.toMatch(/Synthetic Student/);
  });

  it("derives short names and infers types for questions that are not in the class survey", () => {
    expect(shortColumnName("801: How many hours did you sleep last night?")).toBe("how_many_hours_did_you_sleep");
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-anonymous-classic.csv", "utf8"));
    expect(result.columns.map((column) => column.name)).toEqual([
      "how_many_hours_did_you_sleep",
      "favorite_study_place_on_campus",
      "one_way_commute_time_in_minutes",
    ]);
    expect(result.columns.map((column) => column.type)).toEqual(["number", "choice", "number"]);
    expect(result.rows[0]).toEqual(["7.5", "Library", "12"]);
    expect(result.rows[1]?.[0]).toBe("7.5");
    expect(result.columns.map((column) => column.name).join(" ")).not.toMatch(/name|sis|section/);
  });

  it("imports an anonymous Classic export when name and id cells are blank", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-anonymous-blank-ids.csv", "utf8"));
    expect(result.responses).toBe(5);
    expect(result.columns.map((column) => column.name)).toEqual(["preferred_quiet_place_to_study", "hours_of_sleep_last_night"]);
    expect(result.rows.every((row) => row.length === 2)).toBe(true);
  });

  it("flags categories with fewer than 5 responses and can merge or suppress them", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-anonymous-classic.csv", "utf8"));
    const flags = canvasPrivacyFlags(result.columns, result.rows);
    expect(flags.some((flag) => flag.includes("Cafeteria"))).toBe(true);
    const names = result.columns.map((column) => column.name);
    const categorical = result.columns.map((column) => column.type === "choice");
    const merged = mergeSmallCategories(names, result.rows, categorical);
    expect(merged.some((row) => row[1] === "Cafeteria")).toBe(false);
    expect(merged.filter((row) => row[1] === "Other")).toHaveLength(1);
    const suppressed = suppressSmallCategories(names, result.rows, categorical);
    expect(suppressed.some((row) => row[1] === "Cafeteria")).toBe(false);
    expect(canvasPrivacyFlags(result.columns, merged).some((flag) => flag.includes("favorite_study_place_on_campus = Other"))).toBe(true);
  });
});
