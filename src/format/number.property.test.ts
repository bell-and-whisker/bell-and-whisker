import { describe, expect, it } from "vitest";
import { formatDisplay, formatInteger } from "./number";

function expandScientific(text: string): string {
  const match = text.trim().match(/^([+-]?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i);
  if (!match) return text;
  const sign = match[1] === "-" ? "-" : "";
  const whole = match[2] ?? "0";
  const frac = match[3] ?? "";
  const exp = Number(match[4]);
  const digits = `${whole}${frac}`;
  const point = whole.length + exp;
  if (point <= 0) return `${sign}0.${"0".repeat(-point)}${digits}`;
  if (point >= digits.length) return `${sign}${digits}${"0".repeat(point - digits.length)}`;
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}`;
}

function decimalText(value: number): string {
  const text = String(value);
  return /e/i.test(text) ? expandScientific(text) : text;
}

/** Half away from zero on an exact decimal string, using BigInt. */
function exactRound(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  const negative = value < 0 || Object.is(value, -0);
  const raw = decimalText(Math.abs(value));
  const [wholeRaw = "0", fracRaw = ""] = raw.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "") || "0";
  if (digits === 0) {
    const next = fracRaw[0] ?? "0";
    const rounded = next >= "5" ? (BigInt(whole) + 1n).toString() : whole;
    if (rounded === "0") return "0";
    return negative ? `-${rounded}` : rounded;
  }
  const padded = fracRaw.padEnd(digits + 1, "0");
  const keep = padded.slice(0, digits);
  const next = padded[digits] ?? "0";
  let scaled = BigInt(`${whole}${keep}` || "0");
  if (next >= "5") scaled += 1n;
  const text = scaled.toString().padStart(digits + 1, "0");
  const out = `${text.slice(0, text.length - digits)}.${text.slice(text.length - digits)}`;
  if (/^0\.0+$/.test(out)) return out;
  return negative && scaled !== 0n ? `-${out}` : out;
}

function plainInteger(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Object.is(value, -0) || value === 0) return "0";
  if (!Number.isInteger(value)) return String(value);
  return decimalText(value);
}

describe("display oracle", () => {
  it("matches an exact decimal oracle for formatDisplay and formatInteger", async () => {
    const check = (value: number, digits: number) => {
      expect(formatDisplay(value, digits)).toBe(exactRound(nudgeForOracle(value), digits));
      expect(formatInteger(value)).toBe(plainInteger(value));
    };
    try {
      const fc = await import("fast-check");
      fc.assert(
        fc.property(
          fc.double({ min: -1e9, max: 1e9, noNaN: true, noDefaultInfinity: true }),
          fc.integer({ min: 0, max: 6 }),
          check,
        ),
        { numRuns: 400 },
      );
    } catch (error) {
      if (!(error instanceof Error) || !/fast-check/.test(error.message) || !/Cannot find|Failed to load/.test(error.message)) throw error;
      for (let i = 0; i < 400; i++) {
        const value = (i - 200) * 1.0000003 + (i % 7) * 0.0000001;
        check(value, i % 7);
      }
    }
  });

  it("shows the required long values and the C-02 mean", () => {
    expect(formatDisplay(1001463.4561305, 6)).toBe("1001463.456131");
    expect(formatDisplay(1000000000000.14, 2)).toBe("1000000000000.14");
    expect(formatDisplay(123456789012.3454, 3)).toBe("123456789012.345");
    expect(formatDisplay(123456789012345, 2)).toBe("123456789012345.00");
    expect(formatInteger(1234567890123)).toBe("1234567890123");
    expect(formatInteger(1e21)).toBe("1000000000000000000000");
    const mean = (1.2345 + 1.2345 + 1.2355 + 1.2355) / 4;
    expect(formatDisplay(mean, 2)).toBe("1.24");
  });
});

/** Same dust rule the formatter uses, kept here so the oracle stays independent of rounding. */
function nudgeForOracle(value: number): number {
  if (!Number.isFinite(value) || value === 0) return value;
  const candidate = Number(value.toPrecision(15));
  if (!Number.isFinite(candidate) || candidate === value) return value;
  if (Math.abs(candidate - value) > Math.abs(value) * 4 * Number.EPSILON) return value;
  const raw = decimalText(Math.abs(value)).replace(".", "");
  const short = decimalText(Math.abs(candidate)).replace(".", "");
  if (short.length >= raw.length) return value;
  const tail = raw.slice(short.length);
  if (!/^0+$/.test(tail) && !/^9+$/.test(tail)) return value;
  return candidate;
}
