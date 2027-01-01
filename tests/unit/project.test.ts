import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { missingRecipeColumn, parseProject } from "../../src/workspace/project";

describe("project files", () => {
  it("opens a version 1 project", () => {
    const project = parseProject(readFileSync("tests/fixtures/project-v1.bwproj.json", "utf8"));
    expect(project.schemaVersion).toBe(1);
    expect(project.columns).toEqual(["Hours"]);
    expect(project.rows).toHaveLength(3);
  });

  it("round-trips version 2 recipes without storing outputs", () => {
    const saved = {
      format: "bw-project" as const,
      schemaVersion: 2 as const,
      datasetName: "Sleep",
      columns: ["Sleep"],
      rows: [["7"], ["8"]],
      recipes: [
        { id: "summary", options: { column: "Sleep" } },
        { id: "one-mean", options: { proc: "one-mean", column: "Sleep", nullValue: "8", alpha: "0.05", alt: "two", level: "0.95", mode: "data" } },
        { id: "histogram", options: { column: "Sleep", binWidth: 1, histScale: "frequency" } },
      ],
    };
    const parsed = parseProject(JSON.stringify(saved));
    expect(parsed.schemaVersion).toBe(2);
    if (parsed.schemaVersion !== 2) throw new Error("expected version 2");
    expect(parsed.recipes).toEqual(saved.recipes);
    expect(JSON.stringify(parsed)).not.toMatch(/pValue|Mean/);
    expect(missingRecipeColumn(parsed.recipes[0], ["Sleep"])).toBeNull();
    expect(missingRecipeColumn({ id: "summary", options: { column: "Missing" } }, ["Sleep"])).toBe("Missing");
  });
});
