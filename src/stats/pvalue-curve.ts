import { dchisq, dfF, dnorm, dt, qchisq, qf, qt } from "./distributions";
import { formatDisplay, formatPValue } from "../format/number";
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
  const p = digits < 0
    ? formatPValue(spec.pValue, digits)
    : spec.pValue < 0.0001
      ? "less than 0.0001"
      : formatPValue(spec.pValue, digits);
  const stat = digits < 0 ? formatDisplay(spec.statistic, digits) : String(Number(formatDisplay(spec.statistic, digits)));
  const opposite = digits < 0 ? formatDisplay(-Math.abs(spec.statistic), digits) : String(-Math.abs(Number(stat)));
  if (spec.family === "z") {
    const tails = spec.alternative === "two"
      ? `both tails beyond ${stat} and ${opposite}`
      : spec.alternative === "less"
        ? `the left tail at or below ${stat}`
        : `the right tail at or above ${stat}`;
    return `Standard normal curve. The test statistic z = ${stat} is marked. The shaded region is ${tails}. That shaded area is the P-value, ${p}.`;
  }
  if (spec.family === "t") {
    const tails = spec.alternative === "two"
      ? `both tails beyond ${stat} and ${opposite}`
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
    xs.push(x);
    ys.push(densityAt(spec, x));
  }
  return { xs, ys };
}

function densityAt(spec: PValueCurveSpec, x: number): number {
  const y = curveDensity(spec, x);
  return Number.isFinite(y) ? y : 0;
}

/** Tail intervals whose inner edge is exactly the test statistic. */
export function shadeRegions(spec: PValueCurveSpec): Array<{ from: number; to: number; boundary: number }> {
  const { min, max } = curveDomain(spec);
  const stat = Math.min(max, Math.max(min, spec.statistic));
  if (spec.family === "chisq" || spec.family === "f" || spec.alternative === "greater") {
    return [{ from: stat, to: max, boundary: stat }];
  }
  if (spec.alternative === "less") return [{ from: min, to: stat, boundary: stat }];
  const edge = Math.abs(stat);
  return [{ from: min, to: -edge, boundary: -edge }, { from: edge, to: max, boundary: edge }];
}

export function curveXPixel(spec: PValueCurveSpec, x: number, left: number, right: number): number {
  const { min, max } = curveDomain(spec);
  if (max === min) return (left + right) / 2;
  return left + ((x - min) / (max - min)) * (right - left);
}

/** Sample one shaded tail, forcing the statistic itself onto the path. */
export function sampleShade(spec: PValueCurveSpec, from: number, to: number, count = 90): { xs: number[]; ys: number[] } {
  const start = Math.min(from, to);
  const end = Math.max(from, to);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i <= count; i++) {
    const x = start + ((end - start) * i) / count;
    xs.push(x);
    ys.push(densityAt(spec, x));
  }
  const marks = [spec.statistic, -Math.abs(spec.statistic)].filter((mark) => mark > start && mark < end);
  for (const mark of marks) {
    if (xs.some((x) => Math.abs(x - mark) < 1e-12)) continue;
    const at = xs.findIndex((x) => x > mark);
    const index = at < 0 ? xs.length : at;
    xs.splice(index, 0, mark);
    ys.splice(index, 0, densityAt(spec, mark));
  }
  return { xs, ys };
}
