import { describe, expect, it } from "vitest";
import { analysisSteps, decodeAnalysisLink, encodeAnalysisLink } from "../../src/workspace/share-recipe";

describe("analysis links", () => {
  it("round-trips a version 2 recipe without table data", () => {
    const token = encodeAnalysisLink({ id: "histogram", options: { column: "Sleep", markMean: true } }, "weekday-sleep-hours");
    const decoded = decodeAnalysisLink(token);
    expect(decoded?.schemaVersion).toBe(2);
    expect(decoded?.datasetSlug).toBe("weekday-sleep-hours");
    expect(decoded?.recipes[0]?.options.column).toBe("Sleep");
    expect(JSON.stringify(decoded)).not.toContain("rows");
  });

  it("ignores malformed links and links that try to carry rows", () => {
    expect(decodeAnalysisLink("not-a-recipe")).toBeNull();
    expect(decodeAnalysisLink("")).toBeNull();
    const sneaky = btoa(JSON.stringify({ format: "bw-project", schemaVersion: 2, recipes: [{ id: "histogram", options: { column: "Sleep" } }], rows: [["1"]] }));
    expect(decodeAnalysisLink(sneaky)).toBeNull();
  });

  it("writes numbered menu steps", () => {
    const text = analysisSteps({ id: "one-mean", options: { proc: "one-mean", column: "Sleep", nullValue: "8" } }, "Weekday sleep");
    expect(text).toContain("1. Open Weekday sleep.");
    expect(text).toContain("Inference > One Mean");
    expect(text).toContain("nullValue: 8");
  });
});
