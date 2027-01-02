import { describe, expect, it } from "vitest";
import {
  formatDisplay,
  formatInteger,
  formatPValue,
  regressionEquation,
  formatTick,
  roundHalfUp,
} from "./number";
import { twoMeanFromSummary } from "../stats/summary-inference";

describe("formatter", () => {
  it("rounds 1.235, 1.005, and 2.675 half up", () => {
    expect(roundHalfUp(1.235, 2)).toBe("1.24");
    expect(roundHalfUp(1.005, 2)).toBe("1.01");
    expect(roundHalfUp(2.675, 2)).toBe("2.68");
    expect(roundHalfUp(-1.235, 2)).toBe("-1.24");
    expect(roundHalfUp(-1.005, 2)).toBe("-1.01");
    expect(roundHalfUp(-2.675, 2)).toBe("-2.68");
  });

  it("rounds a computed mean stored just below 1.235 up at 2 decimals", () => {
    const mean = (1.2345 + 1.2345 + 1.2355 + 1.2355) / 4;
    expect(mean).toBeLessThan(1.235);
    expect(roundHalfUp(mean, 2)).toBe("1.24");
    expect(formatDisplay(mean, 2)).toBe("1.24");
  });

  it("formats p-values to 4 decimals and uses < 0.0001", () => {
    expect(formatPValue(0.04550026, 4)).toBe("0.0455");
    expect(formatPValue(0.00004, 4)).toBe("< 0.0001");
    expect(formatPValue(0.0001, 4)).toBe("0.0001");
  });

  it("keeps full precision when Unrounded is selected", () => {
    expect(formatDisplay(1.815, -1)).toBe("1.815");
    expect(formatPValue(0.04550026, -1)).toBe("0.04550026");
    expect(formatDisplay(1 / 3, -1)).toBe(String(1 / 3));
  });

  it("shows integers and whole degrees of freedom without decimals", () => {
    expect(formatInteger(9)).toBe("9");
    expect(formatInteger(14)).toBe("14");
    expect(formatInteger(0)).toBe("0");
    expect(formatDisplay(9, 4)).toBe("9.0000");
  });

  it("keeps significant digits past 12 places", () => {
    expect(formatDisplay(1001463.4561305, 6)).toBe("1001463.456131");
    expect(formatDisplay(1000000000000.14, 2)).toBe("1000000000000.14");
    expect(formatDisplay(123456789012.3454, 3)).toBe("123456789012.345");
    expect(formatDisplay(123456789012345, 2)).toBe("123456789012345.00");
    expect(formatInteger(1234567890123)).toBe("1234567890123");
    expect(formatInteger(1e21)).toBe("1000000000000000000000");
  });

  it("formats fractional integers, signed zero, non-finite values, and tiny magnitudes", () => {
    expect(formatInteger(27.11816762103071)).toBe("27.11816762103071");
    expect(formatInteger(-0)).toBe("0");
    expect(formatDisplay(-0, 3)).toBe("0.000");
    expect(roundHalfUp(Number.NaN, 2)).toBe("—");
    expect(formatDisplay(Number.POSITIVE_INFINITY, 2)).toBe("—");
    expect(formatInteger(Number.NEGATIVE_INFINITY)).toBe("—");
    expect(formatDisplay(Number.MIN_VALUE, 6)).toBe("0.000000");
    expect(formatDisplay(1e-7, 8)).toBe("0.00000010");
  });

  it("shows Welch degrees of freedom with the chosen display digits", () => {
    const df = twoMeanFromSummary(15, 7.9, 1.8, 15, 8.4, 1.5).df!;
    expect(Number.isInteger(df)).toBe(false);
    expect(formatDisplay(df, 2)).toBe("27.12");
    expect(formatDisplay(df, 4)).toBe("27.1182");
    expect(formatDisplay(df, 6)).toBe("27.118168");
    expect(formatDisplay(df, -1)).toBe("27.11816762103071");
  });

  it("rounds the mean of 0.01, 0.11, 0.05, and 0.17 to 0.09 at 2 decimals", () => {
    const mean = (0.01 + 0.11 + 0.05 + 0.17) / 4;
    expect(formatDisplay(mean, 2)).toBe("0.09");
    expect(roundHalfUp(mean, 2)).toBe("0.09");
  });

  it("uses the same half-up rounding on chart labels", () => {
    const c02 = (1.2345 + 1.2345 + 1.2355 + 1.2355) / 4;
    expect(formatTick(c02)).toBe("1.24");
    expect(formatTick(2.675)).toBe("2.68");
    expect(formatTick(1e-7)).toBe("0.0000001");
  });

  it("keeps the course regression equation rounding", () => {
    expect(regressionEquation(25241.989773420508, 1545.7449849364207, 0.8195046815114914))
      .toBe("ŷ = 25,242 + 1,546x, r = 0.820");
  });
});
