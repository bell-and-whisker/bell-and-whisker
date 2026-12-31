import { describe, expect, it } from "vitest";
import { clipSegment } from "../../src/charts/clip";
import { regressionEquation } from "../../src/charts/format";

describe("course graph formatting", () => {
  it("rounds the education-income equation the way the course displays it", () => {
    expect(regressionEquation(25241.989773420508, 1545.7449849364207, 0.8195046815114914))
      .toBe("ŷ = 25,242 + 1,546x, r = 0.820");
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
