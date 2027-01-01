import { dbinom, pbinom, pchisq, pf, pnorm, pt, qbinom, qchisq, qf, qnorm, qt } from "./distributions";

export type AreaKind = "left" | "right" | "between" | "outside" | "left-strict" | "right-strict" | "equal";

export interface AreaResult {
  probability: number;
  description: string;
}

export function normalArea(mean: number, sd: number, kind: AreaKind, a: number, b = a): AreaResult {
  if (kind === "left") {
    const p = pnorm(a, mean, sd);
    return { probability: p, description: `P(X ≤ ${a}) = ${p}` };
  }
  if (kind === "right") {
    const p = 1 - pnorm(a, mean, sd);
    return { probability: p, description: `P(X ≥ ${a}) = ${p}` };
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const inside = pnorm(hi, mean, sd) - pnorm(lo, mean, sd);
  if (kind === "between") return { probability: inside, description: `P(${lo} ≤ X ≤ ${hi}) = ${inside}` };
  const outside = 1 - inside;
  return { probability: outside, description: `P(X ≤ ${lo} or X ≥ ${hi}) = ${outside}` };
}

export function tArea(df: number, kind: AreaKind, a: number, b = a): AreaResult {
  const cdf = (x: number) => pt(x, df);
  return continuousArea("t", kind, a, b, cdf);
}

export function chiSquareArea(df: number, kind: AreaKind, a: number, b = a): AreaResult {
  return continuousArea("chi-square", kind, a, b, (x) => pchisq(x, df));
}

export function fArea(df1: number, df2: number, kind: AreaKind, a: number, b = a): AreaResult {
  return continuousArea("F", kind, a, b, (x) => pf(x, df1, df2));
}

function continuousArea(name: string, kind: AreaKind, a: number, b: number, cdf: (x: number) => number): AreaResult {
  if (kind === "left" || kind === "left-strict" || kind === "equal") {
    const p = cdf(a);
    return { probability: p, description: `${name}: P(X ≤ ${a}) = ${p}` };
  }
  if (kind === "right" || kind === "right-strict") {
    const p = 1 - cdf(a);
    return { probability: p, description: `${name}: P(X ≥ ${a}) = ${p}` };
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const inside = cdf(hi) - cdf(lo);
  if (kind === "between") return { probability: inside, description: `${name}: P(${lo} ≤ X ≤ ${hi}) = ${inside}` };
  return { probability: 1 - inside, description: `${name}: two-tailed area outside [${lo}, ${hi}] = ${1 - inside}` };
}

export function binomialArea(n: number, p: number, kind: AreaKind, a: number, b = a): AreaResult {
  const left = (k: number) => (k < 0 ? 0 : pbinom(Math.min(n, Math.floor(k)), n, p));
  if (kind === "left") {
    const prob = left(a);
    return { probability: prob, description: `P(X ≤ ${a}) = ${prob}` };
  }
  if (kind === "left-strict") {
    const k = Math.ceil(a) - 1;
    const prob = left(k);
    return { probability: prob, description: `P(X < ${a}) = ${prob}` };
  }
  if (kind === "equal") {
    const k = Math.round(a);
    const prob = Number.isInteger(a) || Math.abs(a - k) < 1e-12 ? dbinom(k, n, p) : 0;
    return { probability: prob, description: `P(X = ${a}) = ${prob}` };
  }
  if (kind === "right") {
    const k = Math.ceil(a);
    const prob = k <= 0 ? 1 : 1 - left(k - 1);
    return { probability: prob, description: `P(X ≥ ${a}) = ${prob}` };
  }
  if (kind === "right-strict") {
    const k = Math.floor(a) + 1;
    const prob = k <= 0 ? 1 : 1 - left(k - 1);
    return { probability: prob, description: `P(X > ${a}) = ${prob}` };
  }
  const lo = Math.ceil(Math.min(a, b));
  const hi = Math.floor(Math.max(a, b));
  const inside = hi < lo ? 0 : left(hi) - left(lo - 1);
  if (kind === "between") return { probability: inside, description: `P(${lo} ≤ X ≤ ${hi}) = ${inside}` };
  return { probability: 1 - inside, description: `P(X < ${lo} or X > ${hi}) = ${1 - inside}` };
}

export function discreteArea(
  values: number[],
  probs: number[],
  kind: AreaKind,
  a: number,
  b = a,
): AreaResult {
  const pairs = values.map((v, i) => ({ v, p: probs[i] ?? 0 }));
  const sum = (pred: (v: number) => boolean) => pairs.reduce((s, row) => s + (pred(row.v) ? row.p : 0), 0);
  if (kind === "left") {
    const probability = sum((v) => v <= a);
    return { probability, description: `P(X ≤ ${a}) = ${probability}` };
  }
  if (kind === "left-strict") {
    const probability = sum((v) => v < a);
    return { probability, description: `P(X < ${a}) = ${probability}` };
  }
  if (kind === "equal") {
    const probability = sum((v) => v === a);
    return { probability, description: `P(X = ${a}) = ${probability}` };
  }
  if (kind === "right") {
    const probability = sum((v) => v >= a);
    return { probability, description: `P(X ≥ ${a}) = ${probability}` };
  }
  if (kind === "right-strict") {
    const probability = sum((v) => v > a);
    return { probability, description: `P(X > ${a}) = ${probability}` };
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const inside = sum((v) => v >= lo && v <= hi);
  if (kind === "between") return { probability: inside, description: `P(${lo} ≤ X ≤ ${hi}) = ${inside}` };
  return { probability: 1 - inside, description: `P(X < ${lo} or X > ${hi}) = ${1 - inside}` };
}

export function inverseNormal(mean: number, sd: number, p: number, tail: "left" | "right" | "two"): { value: number; low?: number; high?: number } {
  if (tail === "left") return { value: qnorm(p, mean, sd) };
  if (tail === "right") return { value: qnorm(1 - p, mean, sd) };
  const z = qnorm(1 - p / 2);
  return { value: mean + z * sd, low: mean - z * sd, high: mean + z * sd };
}

export function inverseT(df: number, p: number, tail: "left" | "right" | "two") {
  if (tail === "left") return { value: qt(p, df) };
  if (tail === "right") return { value: qt(1 - p, df) };
  const c = qt(1 - p / 2, df);
  return { value: c, low: -c, high: c };
}

export function inverseChiSquare(df: number, p: number, tail: "left" | "right") {
  return { value: tail === "left" ? qchisq(p, df) : qchisq(1 - p, df) };
}

export function inverseF(df1: number, df2: number, p: number, tail: "left" | "right") {
  return { value: tail === "left" ? qf(p, df1, df2) : qf(1 - p, df1, df2) };
}

export function inverseBinomial(n: number, prob: number, p: number) {
  return { value: qbinom(p, n, prob) };
}

export function binomialMasses(n: number, p: number): Array<{ k: number; p: number }> {
  return Array.from({ length: n + 1 }, (_, k) => ({ k, p: dbinom(k, n, p) }));
}
