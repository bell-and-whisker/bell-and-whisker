/**
 * Exact-decimal oracle tests for the display path.
 *
 * Import through src/stats/format so the same file runs on main (formatter in
 * src/stats/format.ts) and on the formatter-refactor branch (re-exports from
 * src/format/number.ts). Missing exports are skipped with a reason in the
 * test name rather than failed.
 *
 * Expected failures are reserved for bugs that already fail on current main.
 * Display-path regressions introduced on other branches must fail CI.
 */
import { describe, expect, it } from "vitest";
import * as fc from "./rounding-fc";
import * as statsFormat from "../../src/stats/format";
import { interpret } from "../../src/stats/interpret";

type FormatApi = typeof statsFormat & {
  formatDisplay?: (value: number, digits: number) => string;
  formatInteger?: (value: number) => string;
  formatFixed: (value: number, digits?: number) => string;
  roundHalfUp: (value: number, digits: number) => string;
};

const formatApi = statsFormat as FormatApi;
const formatDisplay = formatApi.formatDisplay;
const formatInteger = formatApi.formatInteger;
const hasFormatDisplay = typeof formatDisplay === "function";
const hasFormatInteger = typeof formatInteger === "function";

const DIGIT_SETTINGS = [-1, 0, 2, 3, 4, 6] as const;

function expandScientific(text: string): string {
  const trimmed = text.trim();
  const sci = trimmed.match(/^([+-]?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (!sci) return trimmed;
  const sign = sci[1] === "-" ? "-" : "";
  const whole = sci[2] ?? "0";
  const frac = sci[3] ?? "";
  const exp = Number(sci[4]);
  const allDigits = whole + frac;
  const dotPos = whole.length + exp;
  if (dotPos <= 0) return `${sign}0.${"0".repeat(-dotPos)}${allDigits}`;
  if (dotPos >= allDigits.length) return `${sign}${allDigits}${"0".repeat(dotPos - allDigits.length)}`;
  return `${sign}${allDigits.slice(0, dotPos)}.${allDigits.slice(dotPos)}`;
}

/** Independent exact-decimal half-away-from-zero oracle. Never uses toFixed. */
function exactDecimalRoundHalfAwayFromZero(decimalStr: string, digits: number): string {
  const places = Math.max(0, Math.floor(digits));
  const expanded = expandScientific(decimalStr);
  const negative = expanded.startsWith("-");
  const unsigned = negative || expanded.startsWith("+") ? expanded.slice(1) : expanded;
  const [wholeRaw = "0", fracRaw = ""] = unsigned.split(".");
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

function shortestRoundTrip(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Object.is(value, -0) || value === 0) return "0";
  return String(value);
}

function oracleDisplay(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  if (digits < 0) return shortestRoundTrip(value);
  return exactDecimalRoundHalfAwayFromZero(String(value), digits);
}

function plainIntegerDigits(value: number): string {
  const expanded = expandScientific(String(value));
  if (expanded.includes(".")) {
    const [whole, frac = ""] = expanded.split(".");
    if (/^0*$/.test(frac)) return whole === "-0" ? "0" : whole;
  }
  return expanded;
}

function interpretationNumber(value: number, digits: number): string {
  const lines = interpret({
    kind: "correlation",
    variable: "x",
    variable2: "y",
    r: value,
    digits,
    alpha: 0.05,
    level: 0.95,
  });
  const match = lines.join(" ").match(/r = (.+)\.$/);
  if (!match?.[1]) {
    throw new Error(`Could not read interpretation number from: ${lines.join(" ")}`);
  }
  return match[1];
}

describe("formatDisplay oracle", () => {
  it.skipIf(!hasFormatDisplay)(
    "formatDisplay matches the exact-decimal oracle at each digits setting, including Unrounded [skipped when formatDisplay is not exported from src/stats/format]",
    async () => {
      await fc.assert(
        fc.property(
          fc.double({ min: -1e12, max: 1e12, noNaN: true, noDefaultInfinity: true }),
          fc.integer({ min: 0, max: DIGIT_SETTINGS.length - 1 }),
          (x, digitsIndex) => {
            const digits = DIGIT_SETTINGS[digitsIndex] ?? 4;
            expect(formatDisplay!(x, digits)).toBe(oracleDisplay(x, digits));
          },
        ),
        { numRuns: 400 },
      );
    },
  );

  const displayCases: Array<[number, number, string]> = [
    [1001463.4561305, 6, "1001463.456131"],
    [1000000000000.14, 2, "1000000000000.14"],
    [123456789012.3454, 3, "123456789012.345"],
    [123456789012345, 2, "123456789012345.00"],
  ];

  for (const [value, digits, expected] of displayCases) {
    it.skipIf(!hasFormatDisplay)(
      `formatDisplay(${value}, ${digits}) === "${expected}" [skipped when formatDisplay is not exported from src/stats/format]`,
      () => {
        expect(formatDisplay!(value, digits)).toBe(expected);
      },
    );
  }
});

describe("formatInteger oracle", () => {
  it.skipIf(!hasFormatInteger)(
    "formatInteger prints integers of any size as plain digits with no exponent and no lost digits [skipped when formatInteger is not exported from src/stats/format]",
    async () => {
      await fc.assert(
        fc.property(
          fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
          fc.integer({ min: 0, max: 21 }),
          (k, exp) => {
            const value = k * 10 ** exp;
            if (!Number.isFinite(value) || !Number.isInteger(value)) return;
            const text = formatInteger!(value);
            expect(text).toMatch(/^-?\d+$/);
            expect(text).not.toMatch(/e/i);
            expect(text).toBe(plainIntegerDigits(value));
          },
        ),
        { numRuns: 300 },
      );
    },
  );

  it.skipIf(!hasFormatInteger)(
    'formatInteger(1234567890123) === "1234567890123" [skipped when formatInteger is not exported from src/stats/format]',
    () => {
      expect(formatInteger!(1234567890123)).toBe("1234567890123");
    },
  );

  it.skipIf(!hasFormatInteger)(
    'formatInteger(1e21) === "1000000000000000000000" [skipped when formatInteger is not exported from src/stats/format]',
    () => {
      expect(formatInteger!(1e21)).toBe("1000000000000000000000");
    },
  );
});

describe("table vs text consistency", () => {
  it.skipIf(!hasFormatDisplay)(
    "formatDisplay, formatFixed/roundHalfUp, and interpretation text agree [skipped when formatDisplay is not exported from src/stats/format]",
    async () => {
      await fc.assert(
        fc.property(
          fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true }),
          fc.integer({ min: 0, max: DIGIT_SETTINGS.length - 1 }),
          (x, digitsIndex) => {
            const digits = DIGIT_SETTINGS[digitsIndex] ?? 4;
            const table = formatDisplay!(x, digits);
            const fixed = formatApi.formatFixed(x, digits);
            const text = interpretationNumber(x, digits);
            if (digits < 0) {
              const unrounded = shortestRoundTrip(x);
              expect(table).toBe(unrounded);
              expect(fixed).toBe(unrounded);
              expect(text).toBe(unrounded);
            } else {
              const half = formatApi.roundHalfUp(x, digits);
              expect(table).toBe(half);
              expect(fixed).toBe(half);
              expect(text).toBe(half);
            }
          },
        ),
        { numRuns: 300 },
      );
    },
  );

  it.skipIf(!hasFormatDisplay)(
    "mean of [0.01, 0.11, 0.05, 0.17] uses the same 2 dp text in the table formatter and interpretation [skipped when formatDisplay is not exported from src/stats/format]",
    () => {
      const mean = (0.01 + 0.11 + 0.05 + 0.17) / 4;
      const table = formatDisplay!(mean, 2);
      const half = formatApi.roundHalfUp(mean, 2);
      const text = interpretationNumber(mean, 2);
      expect(table).toBe(half);
      expect(text).toBe(half);
    },
  );
});
