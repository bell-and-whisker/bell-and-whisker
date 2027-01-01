import { describe, expect, it } from "vitest";
import { discreteMoments } from "../../src/stats/probability-calc";

describe("custom discrete moments", () => {
  it("matches the mean and SD of 0, 1, 2 with probabilities 0.2, 0.5, 0.3", () => {
    const moments = discreteMoments([0, 1, 2], [0.2, 0.5, 0.3]);
    // Mean = 0*0.2 + 1*0.5 + 2*0.3 = 1.1
    expect(moments.mean).toBeCloseTo(1.1, 12);
    // Variance = 0.2*(0-1.1)^2 + 0.5*(1-1.1)^2 + 0.3*(2-1.1)^2 = 0.49
    expect(moments.sd).toBeCloseTo(0.7, 12);
  });
});
