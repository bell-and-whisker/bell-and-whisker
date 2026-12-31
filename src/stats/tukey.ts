import { dnorm, pnorm, qnorm } from "./distributions";
import { dchisq } from "./distributions";

/**
 * Studentized-range CDF by numerical integration.
 * Used only for optional Tukey HSD after one-way ANOVA.
 */
export function ptukey(q: number, nmeans: number, df: number): number {
  if (!(q >= 0) || nmeans < 2 || !(df > 0)) return NaN;
  if (q === 0) return 0;
  const sMax = df > 2 ? 1 + 8 / Math.sqrt(df) : 12;
  const sSteps = 80;
  const ds = sMax / sSteps;
  let outer = 0;
  for (let i = 0; i < sSteps; i++) {
    const s = (i + 0.5) * ds;
    const w = df * s * s;
    const dens = dchisq(w, df) * 2 * df * s;
    if (!Number.isFinite(dens) || dens === 0) continue;
    outer += dens * rangeProb(q * s, nmeans) * ds;
  }
  return Math.min(1, Math.max(0, outer));
}

function rangeProb(width: number, k: number): number {
  const zMin = -8;
  const zMax = 8;
  const steps = 96;
  const dz = (zMax - zMin) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const z = zMin + (i + 0.5) * dz;
    const span = Math.max(0, pnorm(z) - pnorm(z - width));
    sum += dnorm(z) * span ** (k - 1) * dz;
  }
  return Math.min(1, Math.max(0, k * sum));
}

export function qtukey(p: number, nmeans: number, df: number): number {
  if (!(p > 0 && p < 1)) return NaN;
  let lo = 0;
  let hi = Math.max(8, qnorm(1 - (1 - p) / (nmeans * (nmeans - 1))) * 3);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ptukey(mid, nmeans, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface TukeyPair {
  group1: string;
  group2: string;
  diff: number;
  se: number;
  q: number;
  pValue: number;
  lower: number;
  upper: number;
}

export function tukeyHsd(
  groups: Array<{ name: string; n: number; mean: number }>,
  msWithin: number,
  dfWithin: number,
  level = 0.95,
): TukeyPair[] {
  const k = groups.length;
  const crit = qtukey(level, k, dfWithin);
  const pairs: TukeyPair[] = [];
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const a = groups[i];
      const b = groups[j];
      const diff = a.mean - b.mean;
      const se = Math.sqrt((msWithin / 2) * (1 / a.n + 1 / b.n));
      const q = se === 0 ? (diff === 0 ? 0 : Infinity) : Math.abs(diff) / se;
      const pValue = Number.isFinite(q) ? 1 - ptukey(q, k, dfWithin) : 0;
      const half = crit * se;
      pairs.push({
        group1: a.name,
        group2: b.name,
        diff,
        se,
        q,
        pValue,
        lower: diff - half,
        upper: diff + half,
      });
    }
  }
  return pairs;
}
