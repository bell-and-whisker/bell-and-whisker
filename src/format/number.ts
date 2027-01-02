/** Display helpers. Internal calculations keep full IEEE precision. */

/**
 * Half-up rounding (5 always rounds away from zero) from a decimal string.
 * JavaScript's toFixed uses binary floating point, so 1.815.toFixed(2) is "1.81".
 * A binary value within 4·EPSILON·|x| of a shorter decimal, and whose extra
 * digits are only a 0 or 9 tail, is nudged to that decimal so a computed mean
 * stored as 1.2349999999999999 still rounds as 1.235. Other values keep their
 * own decimal text.
 */
export function roundHalfUp(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  const places = Math.max(0, Math.floor(digits));
  const nudged = nudgeBoundary(value);
  const negative = nudged < 0 || Object.is(nudged, -0);
  const raw = shortestDecimal(Math.abs(nudged));
  const rounded = roundDecimalString(raw, places);
  if (isZeroDecimal(rounded)) return formatZero(places);
  return negative ? `-${rounded}` : rounded;
}

/** Nudge only a binary 0/9 tail that sits within 4·EPSILON·|x| of a shorter decimal. */
export function nudgeBoundary(value: number): number {
  if (!Number.isFinite(value) || value === 0) return value;
  const candidate = Number(value.toPrecision(15));
  if (!Number.isFinite(candidate) || candidate === value) return value;
  const limit = Math.abs(value) * 4 * Number.EPSILON;
  if (Math.abs(candidate - value) > limit) return value;
  const raw = shortestDecimal(Math.abs(value)).replace(".", "");
  const short = shortestDecimal(Math.abs(candidate)).replace(".", "");
  if (short.length >= raw.length) return value;
  const tail = raw.slice(short.length);
  if (!/^0+$/.test(tail) && !/^9+$/.test(tail)) return value;
  return candidate;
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
  if (Object.is(x, -0) || x === 0) return "0";
  return String(x);
}

function plainDigits(x: number): string {
  if (!Number.isFinite(x)) return "—";
  if (Object.is(x, -0) || x === 0) return "0";
  const text = String(x);
  return /e/i.test(text) ? expandScientific(text) : text;
}

export function formatDisplay(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  if (digits < 0) return plainNumber(value);
  return roundHalfUp(value, digits);
}

/** Counts, sample sizes, and whole degrees of freedom stay integers. */
export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Number.isInteger(value)) return plainDigits(value);
  return plainNumber(value);
}

/** Whole counts stay integers. Fractional degrees of freedom keep the display digits. */
export function formatWholeOrDisplay(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  if (Number.isInteger(value)) return formatInteger(value);
  return formatDisplay(value, digits);
}

export function formatPlaces(value: number, digits: number): string {
  return formatDisplay(value, digits);
}

export function formatCoord(value: number): string {
  return formatDisplay(value, 2);
}

/** Drop binary dust from axis tick positions. */
export function snapTick(value: number): number {
  if (!Number.isFinite(value)) return value;
  return Number(value.toPrecision(10));
}

/** Fixed decimals with trailing zeros removed, matching compact edge labels. */
export function formatCompact(value: number, digits: number): string {
  const text = formatDisplay(value, digits);
  if (!text.includes(".")) return text;
  return text.replace(/0+$/, "").replace(/\.$/, "");
}

export function formatPercent(ratio: number, digits = 1): string {
  return `${formatDisplay(ratio * 100, digits)}%`;
}

/** Course display rounding for graph labels, equations, and alt text. */
export function formatTick(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const value = nudgeBoundary(n);
  const abs = Math.abs(value);
  if (abs >= 1000) return groupThousands(roundHalfUp(value, 0));
  if (Math.abs(value - Math.round(value)) < 1e-9) return String(Math.round(value));
  if (abs >= 10) return trimTrailingZero(roundHalfUp(value, 1));
  if (value === 0) return "0";
  if (abs >= 1e-7) return trimTrailingZero(roundHalfUp(value, significantPlaces(value, 3)));
  return Number(roundHalfUp(value, significantPlaces(value, 3))).toExponential();
}

function significantPlaces(value: number, sig: number): number {
  const exp = Math.floor(Math.log10(Math.abs(value)));
  return Math.max(0, sig - 1 - exp);
}

function groupThousands(text: string): string {
  const negative = text.startsWith("-");
  const digits = negative ? text.slice(1) : text;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${grouped}` : grouped;
}

export function formatCourseNumber(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 100) return Math.round(n).toLocaleString("en-US");
  if (abs >= 10) return trimTrailingZero(roundHalfUp(n, 1));
  if (abs >= 1) return trimTrailingZero(roundHalfUp(n, 2));
  return roundHalfUp(n, 3);
}

export function formatCorrelation(r: number): string {
  if (!Number.isFinite(r)) return "—";
  return roundHalfUp(r, 3);
}

export function regressionEquation(intercept: number, slope: number, r: number): string {
  const b0 = formatCourseNumber(intercept);
  const b1 = formatCourseNumber(Math.abs(slope));
  const sign = slope < 0 ? "−" : "+";
  return `ŷ = ${b0} ${sign} ${b1}x, r = ${formatCorrelation(r)}`;
}

function trimTrailingZero(text: string): string {
  return text.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}
