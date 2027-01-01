import { describe, expect, it } from "vitest";
import { collectPairs, linearFit, predict, predictionInterval } from "../../src/stats/regression";

describe("prediction at a chosen X", () => {
  it("matches the fitted line and a wider prediction interval away from the mean", () => {
    const fit = linearFit(collectPairs(["1", "2", "3", "4"], ["2", "4", "5", "8"]));
    expect(predict(fit, 2)).toBeCloseTo(fit.intercept + fit.slope * 2, 10);
    const atMean = predictionInterval(fit, fit.xMean);
    const away = predictionInterval(fit, fit.xMean + 2);
    expect(away.upper - away.lower).toBeGreaterThan(atMean.upper - atMean.lower);
  });
});
