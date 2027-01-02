import { describe, expect, it } from "vitest";
import { formatDisplay, formatFixed, formatPValue, roundHalfUp } from "../../src/stats/format";

describe("half-up display rounding", () => {
  it("rounds 5 away from zero at 2 decimal places", () => {
    expect(roundHalfUp(1.815, 2)).toBe("1.82");
    expect(roundHalfUp(0.565, 2)).toBe("0.57");
    expect(roundHalfUp(3.065, 2)).toBe("3.07");
    expect(roundHalfUp(0.125, 2)).toBe("0.13");
    expect(roundHalfUp(3.455, 2)).toBe("3.46");
  });

  it("rounds negative halves away from zero", () => {
    expect(roundHalfUp(-1.815, 2)).toBe("-1.82");
    expect(roundHalfUp(-0.565, 2)).toBe("-0.57");
    expect(roundHalfUp(-3.065, 2)).toBe("-3.07");
    expect(roundHalfUp(-0.125, 2)).toBe("-0.13");
    expect(roundHalfUp(-3.455, 2)).toBe("-3.46");
  });

  it("formats displayed numbers and p-values with half-up rounding", () => {
    expect(formatFixed(1.815, 2)).toBe("1.82");
    expect(formatDisplay(1.815, 2)).toBe("1.82");
    expect(formatDisplay(0.565, 2)).toBe("0.57");
    expect(formatPValue(0.00004, 4)).toBe("< 0.0001");
    expect(formatPValue(0.00615, 4)).toBe("0.0062");
    expect(formatPValue(0.109599, 4)).toBe("0.1096");
  });

  it("keeps full precision when the display setting is Unrounded", () => {
    expect(formatDisplay(1.815, -1)).toBe("1.815");
    expect(formatPValue(0.04550026, -1)).toBe("0.04550026");
  });
});
