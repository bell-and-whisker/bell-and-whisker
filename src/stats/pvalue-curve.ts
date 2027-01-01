import { dchisq, dfF, dnorm, dt, qchisq, qf, qt } from "./distributions";
import type { Alternative } from "./inference";

export type CurveFamily = "z" | "t" | "chisq" | "f";

export interface PValueCurveSpec {
  family: CurveFamily;
  statistic: number;
  df?: number;
  df2?: number;
  alternative: Alternative;
  pValue: number;
}

export function curveDensity(spec: PValueCurveSpec, x: number): number {
  if (spec.family === "z") return dnorm(x);
  if (spec.family === "t") return dt(x, spec.df ?? 1);
  if (spec.family === "chisq") return x < 0 ? 0 : dchisq(x, spec.df ?? 1);
  return x < 0 ? 0 : dfF(x, spec.df ?? 1, spec.df2 ?? 1);
}

export function curveDomain(spec: PValueCurveSpec): { min: number; max: number } {
  const stat = spec.statistic;
  if (spec.family === "z" || spec.family === "t") {
    const edge = spec.family === "z" ? 3.6 : Math.max(3.6, Math.abs(qt(0.999, spec.df ?? 10)));
    const reach = Math.max(edge, Math.abs(stat) + 0.6);
    return { min: -reach, max: reach };
  }
  if (spec.family === "chisq") {
    const upper = Math.max(qchisq(0.995, spec.df ?? 1), stat * 1.15, (spec.df ?? 1) + 4);
    return { min: 0, max: upper };
  }
  const upper = Math.max(qf(0.995, spec.df ?? 1, spec.df2 ?? 1), stat * 1.15, 4);
  return { min: 0, max: Number.isFinite(upper) ? upper : Math.max(stat * 1.2, 4) };
}

/** True when x lies in the shaded tail region or regions for this test. */
export function inShadedTail(spec: PValueCurveSpec, x: number): boolean {
  if (spec.family === "chisq" || spec.family === "f") return x >= spec.statistic;
  if (spec.alternative === "less") return x <= spec.statistic;
  if (spec.alternative === "greater") return x >= spec.statistic;
  return Math.abs(x) >= Math.abs(spec.statistic);
}

export function curveDescription(spec: PValueCurveSpec, digits = 4): string {
  const p = spec.pValue < 0.0001 ? "less than 0.0001" : spec.pValue.toFixed(digits);
  const stat = Number(spec.statistic.toFixed(digits));
  if (spec.family === "z") {
    const tails = spec.alternative === "two"
      ? `both tails beyond ${stat} and ${-Math.abs(stat)}`
      : spec.alternative === "less"
        ? `the left tail at or below ${stat}`
        : `the right tail at or above ${stat}`;
    return `Standard normal curve. The test statistic z = ${stat} is marked. The shaded region is ${tails}. That shaded area is the P-value, ${p}.`;
  }
  if (spec.family === "t") {
    const tails = spec.alternative === "two"
      ? `both tails beyond ${stat} and ${-Math.abs(stat)}`
      : spec.alternative === "less"
        ? `the left tail at or below ${stat}`
        : `the right tail at or above ${stat}`;
    return `t curve with ${spec.df} degrees of freedom. The test statistic t = ${stat} is marked. The shaded region is ${tails}. That shaded area is the P-value, ${p}.`;
  }
  if (spec.family === "chisq") {
    return `Chi-square curve with ${spec.df} degrees of freedom. The test statistic χ² = ${stat} is marked. The shaded right tail at or above ${stat} is the P-value, ${p}.`;
  }
  return `F curve with ${spec.df} and ${spec.df2} degrees of freedom. The test statistic F = ${stat} is marked. The shaded right tail at or above ${stat} is the P-value, ${p}.`;
}

export function sampleCurve(spec: PValueCurveSpec, count = 180): { xs: number[]; ys: number[] } {
  const { min, max } = curveDomain(spec);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= count; i++) {
    const x = min + ((max - min) * i) / count;
    const y = curveDensity(spec, x);
    xs.push(x);
    ys.push(Number.isFinite(y) ? y : 0);
  }
  return { xs, ys };
}
