import { describe, expect, it } from "vitest";
import { looksLikeCanvasExport } from "../../scripts/check-canvas-csv.mjs";

describe("Canvas CSV guard", () => {
  it("flags a header row with Canvas identity columns", () => {
    expect(looksLikeCanvasExport("Name,ID,SIS ID,Section,email\n")).toBe(true);
  });

  it("does not flag a course dataset header", () => {
    expect(looksLikeCanvasExport("Sleep,Hours\n7,8\n")).toBe(false);
  });
});
