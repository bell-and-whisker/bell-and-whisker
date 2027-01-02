import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canvasImportSummary, canvasPrivacyFlags, isCanvasSurveyCsv, isIdentifyingHeader, parseCanvasSurveyCsv, parseSurveyNumber, shortColumnName } from "../../src/survey/canvas-analysis";
import { mergeSmallCategories, suppressSmallCategories } from "../../src/survey/k-anonymity";

describe("Canvas survey import", () => {
  it("does not treat a generic CSV with an id column as a Canvas survey", () => {
    const generic = "id,val1,val2\n1,10,20\n2,11,21\n";
    expect(isCanvasSurveyCsv(generic)).toBe(false);
    expect(isCanvasSurveyCsv("id,score\n1,9\n")).toBe(false);
    expect(isCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-classic-student-analysis.csv", "utf8"))).toBe(true);
    expect(isCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-named.csv", "utf8"))).toBe(true);
    expect(isCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-anonymous-classic.csv", "utf8"))).toBe(true);
  });

  it("lists the Canvas columns that were removed", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-classic-student-analysis.csv", "utf8"));
    expect(result.strippedColumns).toEqual(expect.arrayContaining(["name", "id", "sis_id", "section", "submitted", "attempt"]));
    expect(canvasImportSummary(result)).toMatch(/Removed columns:/);
    expect(canvasImportSummary(result)).toMatch(/sis_id/);
  });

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
    expect(flags.some((flag) => flag.includes(" and "))).toBe(false);
    const paired = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-pair-check.csv", "utf8"));
    expect(canvasPrivacyFlags(paired.columns, paired.rows).some((flag) => flag.includes(" and "))).toBe(false);
    expect(canvasPrivacyFlags(paired.columns, paired.rows, true).some((flag) => flag.includes(" and "))).toBe(true);
    const names = result.columns.map((column) => column.name);
    const categorical = result.columns.map((column) => column.type === "choice");
    const merged = mergeSmallCategories(names, result.rows, categorical);
    expect(merged.some((row) => row[1] === "Cafeteria")).toBe(false);
    expect(merged.filter((row) => row[1] === "Other")).toHaveLength(1);
    const suppressed = suppressSmallCategories(names, result.rows, categorical);
    expect(suppressed.some((row) => row[1] === "Cafeteria")).toBe(false);
    expect(canvasPrivacyFlags(result.columns, merged).some((flag) => flag.includes("favorite_study_place_on_campus = Other"))).toBe(true);
  });

  it("strips New Quizzes identity columns by name and pattern, and warns about leftover identifiers", () => {
    for (const header of ["Name", "SORTABLE NAME", "id", "User ID", "SIS ID", "SIS Login ID", "Login ID", "Email", "Section", "Section ID", "Section SIS ID", "sis_user_id"]) {
      expect(isIdentifyingHeader(header)).toBe(true);
    }
    expect(isIdentifyingHeader("How many hours did you sleep last night?")).toBe(false);
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-named.csv", "utf8"));
    expect(result.source).toBe("new-quizzes");
    expect(result.columns.map((column) => column.sourceHeader)).toEqual([
      "How many hours did you sleep last night?",
      "Favorite study place",
      "Anything else you want to add?",
    ]);
    expect(result.columns.map((column) => column.sourceHeader).join(" ")).not.toMatch(/name|email|section|sis|login|\bid\b/i);
    expect(result.rows.flat().join(" ")).not.toMatch(/\b9001\b|SYN-A|SEC-1|Introduction to Statistics/);
    expect(result.identityWarnings.some((warning) => warning.includes("email-like"))).toBe(true);
    expect(result.identityWarnings.some((warning) => warning.includes("name that was removed"))).toBe(true);
    expect(result.identityWarnings.join(" ")).not.toMatch(/Synthetic Student|example\.edu/);
  });

  it("reshapes a 31-question New Quizzes export, keeps the latest attempt, and treats essays as text", () => {
    const result = parseCanvasSurveyCsv(readFileSync("tests/fixtures/canvas-new-quizzes-31.csv", "utf8"));
    expect(result.columns).toHaveLength(31);
    expect(result.columns.map((column) => column.name)).toEqual(Array.from({ length: 31 }, (_, index) => `question_${index + 1}`));
    expect(result.columns.some((column) => /item|points/i.test(column.name))).toBe(false);
    expect(result.responses).toBe(30);
    expect(result.droppedEarlierAttempts).toBe(1);
    expect(canvasImportSummary(result)).toMatch(/Kept the latest attempt for each student and dropped 1 earlier attempt/);
    expect(result.columns[15]?.type).toBe("text");
    expect(result.columns[16]?.type).toBe("text");
    expect(result.columns[18]?.type).toBe("text");
    expect(result.columns[0]?.type).toBe("choice");
    expect(result.columns[11]?.type).toBe("number");
    const student5 = result.rows.find((row, index) => result.rawRows[index] && row[0] === "Bus");
    expect(result.rows.some((row) => row[0] === "Bus")).toBe(true);
    expect(student5).toBeTruthy();
    expect(result.rows[1]?.[11]).toBe("7.5");
    expect(result.rows[2]?.[11]).toBe("7.5");
    expect(result.identityWarnings.some((warning) => warning.includes("question_16") && warning.includes("name"))).toBe(true);
    expect(result.identityWarnings.some((warning) => warning.includes("question_17") && warning.includes("email"))).toBe(true);
    const flags = canvasPrivacyFlags(result.columns, result.rows);
    expect(flags.some((flag) => flag.includes("question_16") || flag.includes("question_17") || flag.includes("question_19"))).toBe(false);
    expect(JSON.stringify(result.columns)).not.toMatch(/Fake Student|SIS-/);
  });
});
