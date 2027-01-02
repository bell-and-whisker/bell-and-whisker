import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  collectNumeric,
  histogramBins,
  locatorPercentile,
  sortedCopy,
  summaryMeasures,
} from "../../src/stats/descriptive";
import { formatPValue } from "../../src/stats/format";
import { spokenMath } from "../../src/ui/stat-text";
import { spokenProbability, statusSpeech, tableSizeLabel } from "../../src/ui/a11y-text";
import refs from "../fixtures/r-reference.json";
import { expectRel } from "./helpers";

function nistValues(name: string): number[] {
  const text = readFileSync(`reference/nist/${name}.dat`, "utf8");
  const lines = text.split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].startsWith("Data:")) start = i;
  const vals: number[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const n = Number(lines[i].trim());
    if (Number.isFinite(n) && lines[i].trim() !== "") vals.push(n);
  }
  return vals;
}

describe("locator quartiles", () => {
  it("matches the textbook values on 1..13 and 1..17", () => {
    const a = sortedCopy(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(locatorPercentile(a, 0.25)).toBe(4);
    expect(locatorPercentile(a, 0.5)).toBe(7);
    expect(locatorPercentile(a, 0.75)).toBe(10);
    const b = sortedCopy(Array.from({ length: 17 }, (_, i) => i + 1));
    expect(locatorPercentile(b, 0.25)).toBe(5);
    expect(locatorPercentile(b, 0.5)).toBe(9);
    expect(locatorPercentile(b, 0.75)).toBe(13);
  });

  it("covers n = 4k, 4k+1, 4k+2, 4k+3 against the R locator", () => {
    for (const key of ["n4k", "n4k1", "n4k2", "n4k3"] as const) {
      const row = refs.quartiles[key];
      const xs = sortedCopy(Array.from({ length: row.n }, (_, i) => i + 1));
      expect(locatorPercentile(xs, 0.25)).toBeCloseTo(row.q1, 12);
      expect(locatorPercentile(xs, 0.5)).toBeCloseTo(row.median, 12);
      expect(locatorPercentile(xs, 0.75)).toBeCloseTo(row.q3, 12);
    }
  });
});

describe("NIST StRD univariate", () => {
  const certified: Record<string, { mean: number; sd: number }> = {
    NumAcc1: { mean: 10000002, sd: 1 },
    NumAcc2: { mean: 1.2, sd: 0.1 },
    NumAcc3: { mean: 1000000.2, sd: 0.1 },
    NumAcc4: { mean: 10000000.2, sd: 0.1 },
    Michelso: { mean: 299.8524, sd: 0.0790105478190518 },
    PiDigits: { mean: 4.5348, sd: 2.86733906028871 },
  };

  for (const [name, cert] of Object.entries(certified)) {
    it(`${name} mean and sample SD match certified values`, () => {
      const values = nistValues(name);
      const s = summaryMeasures(collectNumeric(values));
      expectRel(s.mean, cert.mean, 1e-9, `${name} mean`);
      // NumAcc4 inputs (e.g. 10000000.1) are not exact in IEEE-754, so the
      // sample SD of the parsed doubles cannot meet 1e-9. 1e-8 is still
      // more than 6 significant digits versus the certified 0.1.
      const sdTol = name === "NumAcc4" ? 1e-8 : 1e-9;
      expectRel(s.sd, cert.sd, sdTol, `${name} sd`);
      const r = refs.nist_univariate[name as keyof typeof refs.nist_univariate];
      expect(s.n).toBe(r.n);
    });
  }
});

describe("missing values and histogram", () => {
  it("ignores blanks and text and reports missing counts", () => {
    const s = summaryMeasures(collectNumeric(["1", "", "NA", "x", "3", "5"]));
    expect(s.n).toBe(3);
    expect(s.missing).toBe(3);
    expect(s.mean).toBeCloseTo(3, 12);
    const trailing = collectNumeric(["1", "", "3", "", ""]);
    expect(trailing.n).toBe(2);
    expect(trailing.missing).toBe(1);
  });

  it("uses left-inclusive bins", () => {
    const bins = histogramBins([0, 9.9, 10, 19, 20], 0, 10);
    expect(bins.map((b) => b.count)).toEqual([2, 2, 1]);
  });

  it("defaults non-negative durations to a start of 0 and a nice width", () => {
    const values = [3, 6, 8, 9, 10, 11, 23, 30, 43];
    const bins = histogramBins(values);
    expect(bins[0].start).toBe(0);
    expect(bins[0].end - bins[0].start).toBe(5);
    expect(bins.every((b) => !/\d\.\d{3,}/.test(b.label))).toBe(true);
  });
});

describe("P-value display", () => {
  it("uses 4 decimals and the < 0.0001 rule", () => {
    expect(formatPValue(0.00715294)).toBe("0.0072");
    expect(formatPValue(0.00004)).toBe("< 0.0001");
    expect(formatPValue(0.0001)).toBe("0.0001");
    expect(formatPValue(0.8413447, 4)).toBe("0.8413");
    expect(formatPValue(0.0000004, 6)).toBe("< 0.000001");
  });
});

describe("Spoken math labels", () => {
  it("reads hypothesis symbols in words", () => {
    expect(spokenMath("H₀: μ = 8. Hₐ: μ ≠ 8.")).toBe("H-naught: mu = 8. H alternative: mu not equal to 8.");
    expect(spokenMath("x̄")).toBe("x-bar");
    expect(spokenMath("p̂")).toBe("p-hat");
    expect(spokenMath("χ²")).toBe("chi-square");
  });
});

describe("Spoken probability and table size", () => {
  it("reads probability notation in words", () => {
    expect(spokenProbability("P(X < 5) = 0.3770")).toBe("P of X less than 5 equals 0.3770");
    expect(spokenProbability("P(X ≤ 1) = 0.8413")).toBe("P of X less than or equal to 1 equals 0.8413");
    expect(spokenProbability("P(X > 2) = 0.1000")).toBe("P of X greater than 2 equals 0.1000");
    expect(spokenProbability("P(1 ≤ X ≤ 2) = 0.1359")).toBe("P of X between 1 and 2 equals 0.1359");
    expect(tableSizeLabel(15, 1)).toBe("15 rows, 1 column");
    expect(tableSizeLabel(1, 1)).toBe("1 row, 1 column");
    expect(statusSpeech("Selected Sleep, rows 2 to 3.")).toBe("Selected Sleep, rows 2 to 3");
    expect(statusSpeech("   ")).toBe("");
  });
});
