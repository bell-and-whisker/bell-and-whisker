import { describe, expect, it } from "vitest";
import { clipSegment } from "../../src/charts/clip";
import { formatTick, regressionEquation } from "../../src/charts/format";

describe("course graph formatting", () => {
  it("rounds the education-income equation the way the course displays it", () => {
    expect(regressionEquation(25241.989773420508, 1545.7449849364207, 0.8195046815114914))
      .toBe("ŷ = 25,242 + 1,546x, r = 0.820");
  });

  it("keeps small tick labels in decimal form without trailing zeros", () => {
    expect(formatTick(-2.52e-6)).toBe("-0.00000252");
    expect(formatTick(2.5e-7)).toBe("0.00000025");
    expect(formatTick(1e-7)).toBe("0.0000001");
    expect(formatTick(1.5)).toBe("1.5");
    expect(formatTick(12.0)).toBe("12");
    expect(formatTick(-0)).toBe("0");
  });

  it("clips a fitted line to the plot rectangle", () => {
    const clipped = clipSegment(84, -20, 616, 400);
    expect(clipped).not.toBeNull();
    expect(clipped!.y1).toBeGreaterThanOrEqual(40);
    expect(clipped!.y2).toBeLessThanOrEqual(312);
    expect(clipped!.x1).toBeGreaterThanOrEqual(84);
    expect(clipped!.x2).toBeLessThanOrEqual(616);
  });
});
