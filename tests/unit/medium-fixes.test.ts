import { describe, expect, it } from "vitest";
import { formatDisplay, formatFixed } from "../../src/stats/format";
import { oneProportionTest } from "../../src/stats/inference";
import { MENUS } from "../../src/ui/menus";

describe("medium display and validation fixes", () => {
  it("keeps trailing zeros and avoids long floats", () => {
    expect(formatDisplay(9, 4)).toBe("9.0000");
    expect(formatDisplay(0.05833333333333579, 4)).toBe("0.0583");
    expect(formatFixed(1.9599639845400538, 3)).toBe("1.960");
  });

  it("rejects a fractional success count", () => {
    expect(() => oneProportionTest(4.5, 10, 0.5)).toThrow(/whole numbers/);
  });

  it("groups the Workspace menu without changing item labels", () => {
    const workspace = MENUS.find((menu) => menu.id === "workspace");
    expect(workspace?.groups?.map((group) => group.label)).toEqual(["Files", "Table", "Settings", "Survey", "Help"]);
    expect(workspace?.items.map((item) => item.label)).toContain("Spanish mode");
    expect(workspace?.items.map((item) => item.label)).toContain("Survey Builder & Merger (legacy)");
  });
});
