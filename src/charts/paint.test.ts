import { describe, expect, it } from "vitest";
import { chart } from "./paint";

describe("chart paint tokens", () => {
  it("points every chart color at a styles.css custom property", () => {
    for (const value of Object.values(chart)) {
      expect(value.startsWith("var(--")).toBe(true);
    }
  });
});
