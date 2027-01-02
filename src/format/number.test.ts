import { describe, expect, it } from "vitest";
import {
  formatDisplay,
  formatInteger,
  formatPValue,
  regressionEquation,
  roundHalfUp,
} from "./number";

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

  it("shows a bound when a nonzero value rounds to zero", () => {
    expect(formatDisplay(0.00004, 4)).toBe("< 0.00005");
    expect(formatDisplay(-0.00004, 4)).toBe("> -0.00005");
    expect(formatDisplay(0, 4)).toBe("0.0000");
  });

  it("shows integers and whole degrees of freedom without decimals", () => {
    expect(formatInteger(9)).toBe("9");
    expect(formatInteger(14)).toBe("14");
    expect(formatInteger(0)).toBe("0");
    expect(formatDisplay(9, 4)).toBe("9.0000");
  });

  it("keeps the course regression equation rounding", () => {
    expect(regressionEquation(25241.989773420508, 1545.7449849364207, 0.8195046815114914))
      .toBe("ŷ = 25,242 + 1,546x, r = 0.820");
  });
});
