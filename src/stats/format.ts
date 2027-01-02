/** Display helpers. Internal calculations keep full IEEE precision. */

export function roundHalfUp(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  const places = Math.max(0, Math.floor(digits));
  const negative = value < 0;
  const raw = String(Math.abs(value));
  const text = /e/i.test(raw) ? Math.abs(value).toFixed(Math.min(20, places + 8)) : raw;
  const [wholeRaw, fracRaw = ""] = text.split(".");
  const whole = wholeRaw.replace(/^0+(?=\d)/, "") || "0";
  if (places === 0) {
    const next = fracRaw[0] ?? "0";
    const rounded = next >= "5" ? String(Number(whole) + 1) : whole;
    return `${negative && rounded !== "0" ? "-" : ""}${rounded}`;
  }
  const padded = fracRaw.padEnd(places + 1, "0");
  let combined = `${whole}${padded.slice(0, places)}`;
  if ((padded[places] ?? "0") >= "5") {
    const chars = combined.split("");
    for (let i = chars.length - 1; i >= 0; i--) {
      if (chars[i] !== "9") {
        chars[i] = String(Number(chars[i]) + 1);
        break;
      }
      chars[i] = "0";
      if (i === 0) chars.unshift("1");
    }
    combined = chars.join("");
  }
  const split = combined.length - places;
  const outWhole = (split <= 0 ? "0" : combined.slice(0, split)).replace(/^0+(?=\d)/, "") || "0";
  const outFrac = (split <= 0 ? combined.padStart(places, "0") : combined.slice(split)).padEnd(places, "0");
  const body = `${outWhole}.${outFrac}`;
  return `${negative && body !== `0.${"0".repeat(places)}` ? "-" : ""}${body}`;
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
  return roundHalfUp(value, digits);
}
