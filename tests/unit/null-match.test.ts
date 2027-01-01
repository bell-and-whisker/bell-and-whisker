import { describe, expect, it } from "vitest";
import { hypothesizedMatchesSample } from "../../src/stats/null-match";

describe("hypothesized value versus sample statistic", () => {
  it("matches an exact value and a value that agrees after rounding to the entered decimals", () => {
    expect(hypothesizedMatchesSample("0.62", 0.62, true)).toBe(true);
    expect(hypothesizedMatchesSample("0.62", 0.6237, true)).toBe(true);
    expect(hypothesizedMatchesSample("0.624", 0.6237, true)).toBe(true);
    expect(hypothesizedMatchesSample("7.9", 7.92, false)).toBe(true);
    expect(hypothesizedMatchesSample("8", 8, false)).toBe(true);
  });

  it("flags a proportion entered as a percent when it matches the sample proportion", () => {
    expect(hypothesizedMatchesSample("62", 0.62, true)).toBe(true);
    expect(hypothesizedMatchesSample("62", 0.6237, true)).toBe(true);
  });

  it("does not flag values that differ by more than the entered rounding", () => {
    expect(hypothesizedMatchesSample("0.62", 0.626, true)).toBe(false);
    expect(hypothesizedMatchesSample("0.54", 0.51, true)).toBe(false);
    expect(hypothesizedMatchesSample("7.9", 8.1, false)).toBe(false);
    expect(hypothesizedMatchesSample("62", 0.51, true)).toBe(false);
  });
});
