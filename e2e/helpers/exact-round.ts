/**
 * Exact decimal half-up (half away from zero) rounding for comparing UI output
 * against full-precision R goldens. Never uses Number.prototype.toFixed.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type DecimalSetting = "default" | "0" | "2" | "4" | "Unrounded";

export function exactRoundHalfUp(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  const places = Math.max(0, Math.floor(digits));
  const negative = value < 0 || Object.is(value, -0);
  const absStr = expandScientific(String(Math.abs(value)));

  const [wholeRaw = "0", fracRaw = ""] = absStr.split(".");
  const scaledStr = wholeRaw + fracRaw.padEnd(places + 1, "0");
  const keepPart = scaledStr.slice(0, wholeRaw.length + places);
  const nextDigit = Number(scaledStr[wholeRaw.length + places] ?? "0");
  let scaled = BigInt(keepPart || "0");
  if (nextDigit >= 5) scaled += 1n;

  if (scaled === 0n) {
    return places > 0 ? `0.${"0".repeat(places)}` : "0";
  }

  const out = scaled.toString().padStart(places + 1, "0");
  const formatted =
    places === 0
      ? out
      : `${out.slice(0, out.length - places)}.${out.slice(out.length - places)}`;
  return negative ? `-${formatted}` : formatted;
}

function expandScientific(text: string): string {
  const m = text.trim().match(/^(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);
  if (!m) return text;
  const whole = m[1] ?? "0";
  const frac = m[2] ?? "";
  const exp = Number(m[3]);
  const all = whole + frac;
  const dot = whole.length + exp;
  if (dot <= 0) return `0.${"0".repeat(-dot)}${all}`;
  if (dot >= all.length) return `${all}${"0".repeat(dot - all.length)}`;
  return `${all.slice(0, dot)}.${all.slice(dot)}`;
}

export function formatGolden(value: number, setting: DecimalSetting): string {
  if (setting === "Unrounded") return Object.is(value, -0) ? "0" : String(value);
  const digits = setting === "default" ? 4 : Number(setting);
  return exactRoundHalfUp(value, digits);
}

export function formatGoldenPValue(p: number, setting: DecimalSetting): string {
  if (setting === "Unrounded") return Object.is(p, -0) ? "0" : String(p);
  const digits = setting === "default" ? 4 : Number(setting);
  const floor = 10 ** -digits;
  if (p < floor) return `< ${exactRoundHalfUp(floor, digits)}`;
  if (p > 1 - floor) return `> ${exactRoundHalfUp(1 - floor, digits)}`;
  return exactRoundHalfUp(p, digits);
}

/**
 * For Unrounded comparisons where JS and R may differ in the 15th-16th ULP,
 * verify the displayed number parses to within 1e-9 relative tolerance of golden.
 */
export function matchesUnrounded(displayedText: string, expected: number): boolean {
  const matches = displayedText.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi) ?? [];
  const tol = Math.max(1e-9, Math.abs(expected) * 1e-9);
  return matches.some((tok) => {
    const n = Number(tok);
    return Number.isFinite(n) && Math.abs(n - expected) <= tol;
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function loadGoldens(): any {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), "goldens/goldens.json"),
    path.resolve(here, "../../goldens/goldens.json"),
    // PR B can land before the goldens PR; keep a copy next to the harness.
    path.resolve(here, "../goldens.json"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf8"));
    }
  }
  throw new Error(`goldens/goldens.json not found in: ${candidates.join(", ")}`);
}
