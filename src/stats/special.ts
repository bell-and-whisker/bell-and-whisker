/**
 * Special functions used by the distribution layer.
 * Incomplete beta / gamma, erf, and log-gamma come from the MIT-licensed
 * @stdlib packages (bundled; no runtime network). Inverse CDFs use a
 * safeguarded Newton / bisection hybrid on those CDFs.
 */
import betainc from "@stdlib/math-base-special-betainc";
import gammainc from "@stdlib/math-base-special-gammainc";
import erf from "@stdlib/math-base-special-erf";
import erfc from "@stdlib/math-base-special-erfc";
import gammaln from "@stdlib/math-base-special-gammaln";

export { erf, erfc, gammaln };

export function logGamma(x: number): number {
  return gammaln(x);
}

/** Regularized lower incomplete gamma P(a, x). */
export function gammaP(a: number, x: number): number {
  if (x <= 0) return 0;
  if (!Number.isFinite(x) || !Number.isFinite(a) || a <= 0) return NaN;
  return gammainc(x, a, true, false);
}

/** Regularized upper incomplete gamma Q(a, x). */
export function gammaQ(a: number, x: number): number {
  if (x <= 0) return 1;
  if (!Number.isFinite(x) || !Number.isFinite(a) || a <= 0) return NaN;
  return gammainc(x, a, true, true);
}

/** Regularized incomplete beta I_x(a, b). */
export function betaI(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (!Number.isFinite(x) || a <= 0 || b <= 0) return NaN;
  return betainc(x, a, b, true, false);
}

export function logChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return gammaln(n + 1) - gammaln(k + 1) - gammaln(n - k + 1);
}

/**
 * Invert a strictly increasing CDF on [lo, hi] by bisection.
 * Returns NaN if p is outside (0, 1) or the bracket cannot be established.
 */
export function invertCdf(
  cdf: (x: number) => number,
  p: number,
  lo: number,
  hi: number,
  tol = 1e-14,
  maxIter = 200,
): number {
  if (!(p > 0 && p < 1)) {
    if (p === 0) return lo;
    if (p === 1) return hi;
    return NaN;
  }
  let a = lo;
  let b = hi;
  // Expand the bracket if needed.
  let fa = cdf(a) - p;
  let fb = cdf(b) - p;
  let expand = 0;
  while (fa > 0 && expand < 60) {
    a = a === 0 ? -1 : a * 2;
    fa = cdf(a) - p;
    expand += 1;
  }
  expand = 0;
  while (fb < 0 && expand < 60) {
    b = b === 0 ? 1 : b * 2;
    fb = cdf(b) - p;
    expand += 1;
  }
  if (fa > 0 || fb < 0) return NaN;
  for (let i = 0; i < maxIter; i++) {
    const mid = 0.5 * (a + b);
    const fm = cdf(mid) - p;
    if (Math.abs(fm) < tol || (b - a) < tol * Math.max(1, Math.abs(mid))) {
      return mid;
    }
    if (fm < 0) a = mid;
    else b = mid;
  }
  return 0.5 * (a + b);
}
