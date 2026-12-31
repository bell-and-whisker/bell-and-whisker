/** Display helpers. Internal calculations keep full IEEE precision. */

export function formatPValue(p: number): string {
  if (!Number.isFinite(p)) return "—";
  if (p < 0.0001) return "< 0.0001";
  if (p > 0.9999) return "> 0.9999";
  return p.toFixed(4);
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
  return x.toFixed(digits);
}
