/** Display helpers. Internal calculations keep full IEEE precision. */

export function formatPValue(p: number, digits = 4): string {
  if (!Number.isFinite(p)) return "—";
  const places = Math.max(0, Math.floor(digits));
  const floor = 10 ** -places;
  if (p < floor) return `< ${floor.toFixed(places)}`;
  if (p > 1 - floor) return `> ${(1 - floor).toFixed(places)}`;
  return p.toFixed(places);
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
