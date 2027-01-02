/**
 * Property-based tests for half-up rounding (fast-check).
 *
 * Negative-number convention:
 *   Follows src/stats/format.ts ("5 always rounds away from zero") and
 *   tests/unit/format-round.test.ts: roundHalfUp(-1.815, 2) === "-1.82".
 *   Zero values (including -0 and tiny negatives rounding to 0) omit the sign.
 *
 * Note: imports from ../../src/stats/format — update path if src/ is refactored.
 * Property helpers come from ./rounding-fc so CI can run without a root
 * fast-check dependency; that helper loads fast-check when the package exists.
 */
import { describe, expect, it } from "vitest";
import * as fc from "./rounding-fc";
import {
  formatDisplay,
  formatFixed,
  formatPValue,
  roundHalfUp,
} from "../../src/stats/format";

/**
 * Independent exact-decimal half-away-from-zero oracle using string/BigInt arithmetic
 * on the shortest decimal string representation (never calls Number.prototype.toFixed).
 */
function exactDecimalRoundHalfAwayFromZero(decimalStr: string, digits: number): string {
  const places = Math.max(0, Math.floor(digits));
  const trimmed = decimalStr.trim();
  const negative = trimmed.startsWith("-");
  const unsigned = negative || trimmed.startsWith("+") ? trimmed.slice(1) : trimmed;

  // Expand scientific notation if present
  let plain = unsigned;
  const sci = unsigned.match(/^(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (sci) {
    const whole = sci[1] ?? "0";
    const frac = sci[2] ?? "";
    const exp = Number(sci[3]);
    const allDigits = whole + frac;
    const dotPos = whole.length + exp;
    if (dotPos <= 0) {
      plain = "0." + "0".repeat(-dotPos) + allDigits;
    } else if (dotPos >= allDigits.length) {
      plain = allDigits + "0".repeat(dotPos - allDigits.length);
    } else {
      plain = allDigits.slice(0, dotPos) + "." + allDigits.slice(dotPos);
    }
  }

  const [wholeRaw = "0", fracRaw = ""] = plain.split(".");
  const scaledStr = wholeRaw + fracRaw.padEnd(places + 1, "0");
  const keepPart = scaledStr.slice(0, wholeRaw.length + places);
  const roundDigit = Number(scaledStr[wholeRaw.length + places] ?? "0");
  let scaled = BigInt(keepPart || "0");
  if (roundDigit >= 5) scaled += 1n;

  if (scaled === 0n) {
    return places > 0 ? `0.${"0".repeat(places)}` : "0";
  }

  const digitsOut = scaled.toString().padStart(places + 1, "0");
  const result =
    places === 0
      ? digitsOut
      : `${digitsOut.slice(0, digitsOut.length - places)}.${digitsOut.slice(digitsOut.length - places)}`;
  return negative ? `-${result}` : result;
}

describe("roundHalfUp — known float edges & exact ties", () => {
  const floatEdges: Array<[number, number, string]> = [
    [1.235, 2, "1.24"],
    [1.005, 2, "1.01"],
    [2.675, 2, "2.68"],
    [123456.785, 2, "123456.79"],
    [1.815, 2, "1.82"],
    [0.565, 2, "0.57"],
    [3.065, 2, "3.07"],
    [0.125, 2, "0.13"],
    [3.455, 2, "3.46"],
    [1.0005, 3, "1.001"],
    [0.00615, 4, "0.0062"],
    [0.5, 0, "1"],
    [2.5, 0, "3"],
    [9.995, 2, "10.00"],
    [99.995, 2, "100.00"],
    // Negatives: half away from zero
    [-1.235, 2, "-1.24"],
    [-1.005, 2, "-1.01"],
    [-2.675, 2, "-2.68"],
    [-123456.785, 2, "-123456.79"],
    [-0.5, 0, "-1"],
    [-2.5, 0, "-3"],
    [-9.995, 2, "-10.00"],
    // Zeroes never carry a negative sign
    [-0, 2, "0.00"],
    [-0, 0, "0"],
    [-0.001, 2, "0.00"],
    [-0.0049, 2, "0.00"],
    [-0.005, 2, "-0.01"],
    // Scientific notation magnitudes
    [1e-7, 6, "0.000000"],
    [5e-7, 6, "0.000001"],
    [-5e-7, 6, "-0.000001"],
  ];

  for (const [val, digits, expected] of floatEdges) {
    it(`roundHalfUp(${Object.is(val, -0) ? "-0" : val}, ${digits}) === "${expected}"`, () => {
      expect(roundHalfUp(val, digits)).toBe(expected);
      expect(formatFixed(val, digits)).toBe(expected);
      expect(formatDisplay(val, digits)).toBe(expected);
    });
  }

  it("returns em-dash for non-finite inputs", () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      expect(roundHalfUp(bad, 2)).toBe("—");
      expect(formatDisplay(bad, 2)).toBe("—");
      expect(formatDisplay(bad, -1)).toBe("—");
      expect(formatPValue(bad, 4)).toBe("—");
    }
  });

  // Known bug C-02 from Round 2 QA:
  // Mean of [1.2345, 1.2345, 1.2355, 1.2355] is mathematically 1.235 exactly,
  // but IEEE-754 arithmetic produces 1.2349999999999999, which roundHalfUp(x, 2)
  // formats as "1.23" instead of "1.24". Marked it.fails so a fix PR clears it.
  it.fails("[C-02] computed float 1.2349999999999999 (mean of 1.2345,1.2345,1.2355,1.2355) rounds to 1.24", () => {
    const computedMean = (1.2345 + 1.2345 + 1.2355 + 1.2355) / 4;
    expect(roundHalfUp(computedMean, 2)).toBe("1.24");
  });
});

describe("roundHalfUp — fast-check properties", () => {
  it("exact decimal half-ties (k + 0.5) * 10^-d always round away from zero", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: -500_000, max: 500_000 }),
        fc.integer({ min: 0, max: 5 }),
        (k, d) => {
          const sign = k < 0 ? "-" : "";
          const absK = Math.abs(k);
          // Construct exact decimal string for ±(absK + 0.5) * 10^-d
          const scaled = BigInt(absK) * 10n + 5n; // at d+1 decimal places
          const rawDigits = scaled.toString().padStart(d + 2, "0");
          const whole = rawDigits.slice(0, rawDigits.length - (d + 1));
          const frac = rawDigits.slice(rawDigits.length - (d + 1));
          const exactStr = `${sign}${whole}.${frac}`;
          const asNum = Number(exactStr);
          // Only assert when JS Number's shortest decimal matches exactStr
          // (i.e. not lost to float precision beyond 15 sig figs)
          if (Number(exactStr).toString() !== exactStr && !/e/i.test(String(asNum))) {
            // Normalize leading/trailing zeroes before comparing
            if (Math.abs(asNum) > 1e12) return;
          }
          const expected = exactDecimalRoundHalfAwayFromZero(String(asNum), d);
          expect(roundHalfUp(asNum, d)).toBe(expected);

          // Specifically for representable exact ties, verify magnitude moved away from zero
          const expectedTie = exactDecimalRoundHalfAwayFromZero(exactStr, d);
          if (exactDecimalRoundHalfAwayFromZero(String(asNum), d) === expectedTie) {
            expect(roundHalfUp(asNum, d)).toBe(expectedTie);
          }
        },
      ),
      { numRuns: 500 },
    );
  });

  it("matches independent BigInt exact-decimal oracle for arbitrary finite doubles", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 6 }),
        (x, d) => {
          const actual = roundHalfUp(x, d);
          const expected = exactDecimalRoundHalfAwayFromZero(String(x), d);
          expect(actual).toBe(expected);
        },
      ),
      { numRuns: 1000 },
    );
  });

  it("is odd-symmetric (half away from zero) and never outputs -0", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e8, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 6 }),
        (x, d) => {
          const pos = roundHalfUp(x, d);
          const neg = roundHalfUp(-x, d);
          const zeroStr = d === 0 ? "0" : `0.${"0".repeat(d)}`;
          if (pos === zeroStr) {
            expect(neg).toBe(zeroStr);
          } else {
            expect(neg).toBe(`-${pos}`);
          }
          expect(neg).not.toMatch(/^-0(\.0+)?$/);
        },
      ),
      { numRuns: 500 },
    );
  });

  it("is monotonic: a <= b implies Number(roundHalfUp(a, d)) <= Number(roundHalfUp(b, d))", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: -1e7, max: 1e7, noNaN: true, noDefaultInfinity: true }),
        fc.double({ min: -1e7, max: 1e7, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 6 }),
        (u, v, d) => {
          const a = Math.min(u, v);
          const b = Math.max(u, v);
          expect(Number(roundHalfUp(a, d))).toBeLessThanOrEqual(Number(roundHalfUp(b, d)));
        },
      ),
      { numRuns: 500 },
    );
  });

  it("output format has exact decimal places and error <= 0.5 * 10^-d", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: -1e7, max: 1e7, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 6 }),
        (x, d) => {
          const out = roundHalfUp(x, d);
          if (d === 0) {
            expect(out).toMatch(/^-?\d+$/);
          } else {
            expect(out).toMatch(new RegExp(`^-?\\d+\\.\\d{${d}}$`));
          }
          const halfStep = 0.5 * 10 ** -d;
          expect(Math.abs(Number(out) - x)).toBeLessThanOrEqual(halfStep + 1e-11);
        },
      ),
      { numRuns: 500 },
    );
  });

  it("Unrounded (digits = -1) never throws and preserves numeric value", async () => {
    await fc.assert(
      fc.property(
        fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true }),
        (x) => {
          const out = formatDisplay(x, -1);
          expect(Number(out)).toBe(x === 0 ? 0 : x);
          if (x >= 0 && x <= 1) {
            const pOut = formatPValue(x, -1);
            expect(Number(pOut)).toBe(x === 0 ? 0 : x);
          }
        },
      ),
      { numRuns: 300 },
    );
  });
});
