import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tableFromText } from "../../src/data/csv";
import { collectNumeric, histogramBarValue, histogramBins, locatorPercentile, sortedCopy } from "../../src/stats/descriptive";
import { frequencyTable, groupFrequencyOther } from "../../src/stats/frequency";

function rLocator(values: number[], p: number): number {
  const out = execFileSync("Rscript", ["-e", `
locator_quantile <- function(x, p) {
  x <- sort(x[is.finite(x)])
  n <- length(x)
  if (n == 0) return(NA_real_)
  if (n == 1) return(x[1])
  if (p <= 0) return(x[1])
  if (p >= 1) return(x[n])
  L <- p * n
  nearest <- round(L)
  if (abs(L - nearest) < 1e-10) {
    k <- as.integer(nearest)
    if (k <= 0) return(x[1])
    if (k >= n) return(x[n])
    return(mean(c(x[k], x[k + 1])))
  }
  x[ceiling(L)]
}
cat(locator_quantile(c(${values.join(",")}), ${p}))
`], { encoding: "utf8" });
  return Number(out.trim());
}

describe("parity gaps", () => {
  it("matches the textbook locator percentile to R for free-form p", () => {
    const table = tableFromText(readFileSync("public/datasets/weekday-sleep-hours.csv", "utf8"));
    const values = collectNumeric(table.rows.map((r) => r[0])).values;
    const sorted = sortedCopy(values);
    for (const pct of [0, 10, 25, 37.5, 50, 80, 90, 100]) {
      const ours = locatorPercentile(sorted, pct / 100);
      const theirs = rLocator(values, pct / 100);
      expect(ours).toBeCloseTo(theirs, 10);
    }
  });

  it("groups rare categories into Other below a threshold or beyond the top N", () => {
    const table = frequencyTable(["Bus", "Drive", "Drive", "Drive", "Walk", "Bus", "Drive", "Remote"]);
    const below = groupFrequencyOther(table, { kind: "below", threshold: 2 });
    expect(below.rows.map((r) => r.value)).toEqual(["Bus", "Drive", "Other"]);
    expect(below.rows.at(-1)?.frequency).toBe(2);
    expect(below.rows.at(-1)?.cumulative).toBe(8);

    const top = groupFrequencyOther(table, { kind: "top", count: 2 });
    expect(top.rows.map((r) => r.value)).toEqual(["Bus", "Drive", "Other"]);
    expect(top.rows.find((r) => r.value === "Other")?.frequency).toBe(2);
  });

  it("scales histogram bars by relative frequency and density", () => {
    const bins = histogramBins([1, 2, 2, 3, 8], 0, 2);
    const first = bins[0];
    expect(histogramBarValue(first, "frequency")).toBe(first.count);
    expect(histogramBarValue(first, "relative")).toBeCloseTo(first.count / 5, 10);
    expect(histogramBarValue(first, "density")).toBeCloseTo(first.relative / 2, 10);
    const area = bins.reduce((sum, bin) => sum + histogramBarValue(bin, "density") * (bin.end - bin.start), 0);
    expect(area).toBeCloseTo(1, 10);
  });
});
