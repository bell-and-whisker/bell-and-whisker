/** Display helpers. Internal calculations keep full IEEE precision. */

/**
 * Half-up rounding (5 always rounds away from zero) from a decimal string.
 * JavaScript's toFixed uses binary floating point, so 1.815.toFixed(2) is "1.81".
 */
export function roundHalfUp(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  const places = Math.max(0, Math.floor(digits));
  const negative = value < 0 || Object.is(value, -0);
  const raw = shortestDecimal(Math.abs(value));
  const rounded = roundDecimalString(raw, places);
  if (isZeroDecimal(rounded)) return formatZero(places);
  return negative ? `-${rounded}` : rounded;
}

function formatZero(places: number): string {
  return places > 0 ? `0.${"0".repeat(places)}` : "0";
}

function isZeroDecimal(text: string): boolean {
  return /^0(?:\.0+)?$/.test(text);
}

function shortestDecimal(value: number): string {
  if (value === 0) return "0";
  let text = String(value);
  if (/e/i.test(text)) text = expandScientific(text);
  return text;
}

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

function roundDecimalString(raw: string, digits: number): string {
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholeRaw, fracRaw = ""] = unsigned.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "") || "0";
  const frac = fracRaw;
  if (digits === 0) {
    const next = frac[0] ?? "0";
    const roundedWhole = next >= "5" ? incrementDigits(whole) : whole;
    return `${negative ? "-" : ""}${roundedWhole}`;
  }
  const padded = frac.padEnd(digits + 1, "0");
  const keep = padded.slice(0, digits);
  const next = padded[digits] ?? "0";
  let combined = `${whole}${keep}`;
  if (next >= "5") combined = incrementDigits(combined);
  const split = combined.length - digits;
  const outWhole = (split <= 0 ? "0" : combined.slice(0, split)).replace(/^0+(?=\d)/, "") || "0";
  const outFrac = (split <= 0 ? combined.padStart(digits, "0") : combined.slice(split)).padEnd(digits, "0");
  return `${negative ? "-" : ""}${outWhole}.${outFrac}`;
}

function incrementDigits(digits: string): string {
  const chars = digits.split("");
  for (let i = chars.length - 1; i >= 0; i--) {
    if (chars[i] !== "9") {
      chars[i] = String(Number(chars[i]) + 1);
      return chars.join("");
    }
    chars[i] = "0";
  }
  return `1${chars.join("")}`;
}

export function formatPValue(p: number, digits = 4): string {
  if (!Number.isFinite(p)) return "—";
  if (digits < 0) return plainNumber(p);
  const places = Math.max(0, Math.floor(digits));
  const floor = 10 ** -places;
  if (p < floor) return `< ${roundHalfUp(floor, places)}`;
  if (p > 1 - floor) return `> ${roundHalfUp(1 - floor, places)}`;
  return roundHalfUp(p, places);
}

export function formatNumber(x: number, sig = 6): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const abs = Math.abs(x);
  if (abs >= 1e6 || (abs < 1e-4 && abs > 0)) return x.toExponential(sig - 1);
  return Number(x.toPrecision(sig)).toString();
}

export function formatFixed(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return "—";
  if (digits < 0) return plainNumber(x);
  return roundHalfUp(x, digits);
}

/** Plain number for course copy: no commas, units, or thousands separators. */
export function plainNumber(x: number): string {
  if (!Number.isFinite(x)) return "—";
  if (Object.is(x, -0)) return "0";
  return String(x);
}

export function formatDisplay(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  if (digits < 0) return plainNumber(value);
  if (Number.isInteger(value) && Math.abs(value) < 1e6) return String(value);
  return roundHalfUp(value, digits);
}
