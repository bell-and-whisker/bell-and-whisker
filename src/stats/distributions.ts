import { betaI, erf, erfc, gammaP, gammaQ, invertCdf, logChoose, logGamma } from "./special";

const SQRT2 = Math.SQRT2;
const SQRT2PI = Math.sqrt(2 * Math.PI);

export type Tail = "lower" | "upper" | "two";

function clamp01(p: number): number {
  if (p < 0) return 0;
  if (p > 1) return 1;
  return p;
}

/* ---------- Normal ---------- */

export function dnorm(x: number, mean = 0, sd = 1): number {
  if (!(sd > 0)) return NaN;
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * SQRT2PI);
}

export function pnorm(x: number, mean = 0, sd = 1): number {
  if (!(sd > 0)) return NaN;
  const z = (x - mean) / sd;
  // erfc is more accurate in the tails than 1 - erf.
  return 0.5 * erfc(-z / SQRT2);
}

export function qnorm(p: number, mean = 0, sd = 1): number {
  if (!(sd > 0) || !(p >= 0 && p <= 1)) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  // Acklam rational approximation, then one Halley step.
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const plow = 0.02425;
  const phigh = 1 - plow;
  let q: number;
  let r: number;
  let z: number;
  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    z =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p > phigh) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    z =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    q = p - 0.5;
    r = q * q;
    z =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  // Halley refinement
  const e = pnorm(z) - p;
  const u = e * SQRT2PI * Math.exp(0.5 * z * z);
  z = z - u / (1 + 0.5 * z * u);
  return mean + sd * z;
}

/* ---------- Student t ---------- */

export function dt(x: number, df: number): number {
  if (!(df > 0)) return NaN;
  const logc =
    logGamma((df + 1) / 2) - logGamma(df / 2) - 0.5 * Math.log(df * Math.PI);
  return Math.exp(logc - ((df + 1) / 2) * Math.log(1 + (x * x) / df));
}

export function pt(x: number, df: number): number {
  if (!(df > 0) || !Number.isFinite(x)) return NaN;
  const xt = df / (df + x * x);
  const ib = betaI(xt, df / 2, 0.5);
  // P(T <= x) = 1 - 0.5 * I_{df/(df+x^2)}(df/2, 1/2) for x >= 0
  if (x >= 0) return 1 - 0.5 * ib;
  return 0.5 * ib;
}

export function qt(p: number, df: number): number {
  if (!(df > 0) || !(p >= 0 && p <= 1)) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  const start = qnorm(p) * Math.sqrt(df / Math.max(df - 2, 0.5));
  const span = Math.max(10, Math.abs(start) * 4);
  return invertCdf((t) => pt(t, df), p, -span, span);
}

/* ---------- Chi-square ---------- */

export function dchisq(x: number, df: number): number {
  if (!(df > 0) || x < 0) return x < 0 ? 0 : NaN;
  if (x === 0) return df < 2 ? Infinity : df === 2 ? 0.5 : 0;
  const k = df / 2;
  return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.LN2 - logGamma(k));
}

export function pchisq(x: number, df: number): number {
  if (!(df > 0)) return NaN;
  if (x <= 0) return 0;
  return gammaP(df / 2, x / 2);
}

export function qchisq(p: number, df: number): number {
  if (!(df > 0) || !(p >= 0 && p <= 1)) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  return invertCdf((x) => pchisq(x, df), p, 0, Math.max(10, df + 10 * Math.sqrt(2 * df)));
}

export function pchisqUpper(x: number, df: number): number {
  if (!(df > 0)) return NaN;
  if (x <= 0) return 1;
  return gammaQ(df / 2, x / 2);
}

/* ---------- F ---------- */

export function dfF(x: number, df1: number, df2: number): number {
  if (!(df1 > 0 && df2 > 0) || x < 0) return x < 0 ? 0 : NaN;
  if (x === 0) return df1 < 2 ? Infinity : df1 === 2 ? 1 : 0;
  const logp =
    (df1 / 2) * Math.log(df1) +
    (df2 / 2) * Math.log(df2) +
    (df1 / 2 - 1) * Math.log(x) -
    ((df1 + df2) / 2) * Math.log(df2 + df1 * x) -
    (logGamma(df1 / 2) + logGamma(df2 / 2) - logGamma((df1 + df2) / 2));
  return Math.exp(logp);
}

export function pf(x: number, df1: number, df2: number): number {
  if (!(df1 > 0 && df2 > 0)) return NaN;
  if (x <= 0) return 0;
  const z = (df1 * x) / (df1 * x + df2);
  return betaI(z, df1 / 2, df2 / 2);
}

export function qf(p: number, df1: number, df2: number): number {
  if (!(df1 > 0 && df2 > 0) || !(p >= 0 && p <= 1)) return NaN;
  if (p === 0) return 0;
  if (p === 1) return Infinity;
  return invertCdf((x) => pf(x, df1, df2), p, 0, 10);
}

export function pfUpper(x: number, df1: number, df2: number): number {
  if (!(df1 > 0 && df2 > 0)) return NaN;
  if (x <= 0) return 1;
  const z = df2 / (df2 + df1 * x);
  return betaI(z, df2 / 2, df1 / 2);
}

/* ---------- Binomial ---------- */

export function dbinom(k: number, n: number, p: number): number {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(k)) return NaN;
  if (p < 0 || p > 1) return NaN;
  if (k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function pbinom(k: number, n: number, p: number): number {
  if (!Number.isInteger(n) || n < 0) return NaN;
  if (p < 0 || p > 1) return NaN;
  if (k < 0) return 0;
  if (k >= n) return 1;
  if (p === 0) return 1;
  if (p === 1) return k >= n ? 1 : 0;
  // Use the regularized incomplete beta identity:
  // P(X <= k) = I_{1-p}(n-k, k+1)
  return clamp01(betaI(1 - p, n - k, k + 1));
}

export function pbinomUpper(k: number, n: number, p: number): number {
  // P(X >= k)
  if (k <= 0) return 1;
  return clamp01(1 - pbinom(k - 1, n, p));
}

export function qbinom(prob: number, n: number, p: number): number {
  if (!(prob >= 0 && prob <= 1) || !Number.isInteger(n) || n < 0) return NaN;
  if (prob === 0) return 0;
  if (prob === 1) return n;
  let lo = 0;
  let hi = n;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (pbinom(mid, n, p) >= prob) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export function pValueFromStat(
  cdfLower: number,
  alternative: "two" | "less" | "greater",
): number {
  if (alternative === "less") return clamp01(cdfLower);
  if (alternative === "greater") return clamp01(1 - cdfLower);
  const lower = Math.min(cdfLower, 1 - cdfLower);
  return clamp01(2 * lower);
}

export { erf };
