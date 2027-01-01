import { pf, pt, qt } from "./distributions";
import { parseNumericCell } from "./descriptive";

export interface PairedSample {
  x: number[];
  y: number[];
  n: number;
  missing: number;
}

export function collectPairs(
  xCells: Array<string | number | null | undefined>,
  yCells: Array<string | number | null | undefined>,
): PairedSample {
  const nRows = Math.min(xCells.length, yCells.length);
  const x: number[] = [];
  const y: number[] = [];
  let missing = 0;
  for (let i = 0; i < nRows; i++) {
    const xv = parseNumericCell(xCells[i]);
    const yv = parseNumericCell(yCells[i]);
    if (xv === null || yv === null) missing += 1;
    else {
      x.push(xv);
      y.push(yv);
    }
  }
  return { x, y, n: x.length, missing };
}

export interface LinearFit {
  n: number;
  missing: number;
  intercept: number;
  slope: number;
  r: number;
  rSquared: number;
  se: number;
  interceptSe: number;
  slopeSe: number;
  interceptT: number;
  slopeT: number;
  interceptP: number;
  slopeP: number;
  df: number;
  ssx: number;
  ssr: number;
  sse: number;
  sst: number;
  f: number;
  fP: number;
  xMean: number;
  yMean: number;
}

export function linearFit(pairs: PairedSample): LinearFit {
  const { x, y, n, missing } = pairs;
  const empty: LinearFit = {
    n, missing, intercept: NaN, slope: NaN, r: NaN, rSquared: NaN, se: NaN,
    interceptSe: NaN, slopeSe: NaN, interceptT: NaN, slopeT: NaN,
    interceptP: NaN, slopeP: NaN, df: NaN, ssx: NaN, ssr: NaN, sse: NaN, sst: NaN,
    f: NaN, fP: NaN, xMean: NaN, yMean: NaN,
  };
  if (n < 2) return empty;

  let xMean = 0;
  let yMean = 0;
  for (let i = 0; i < n; i++) {
    xMean += (x[i] - xMean) / (i + 1);
    yMean += (y[i] - yMean) / (i + 1);
  }
  let ssx = 0;
  let ssy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - xMean;
    const dy = y[i] - yMean;
    ssx += dx * dx;
    ssy += dy * dy;
    sxy += dx * dy;
  }
  if (ssx === 0) return { ...empty, xMean, yMean, sst: ssy };

  const slope = sxy / ssx;
  const intercept = yMean - slope * xMean;
  const r = ssy === 0 ? (sxy === 0 ? NaN : Math.sign(sxy)) : sxy / Math.sqrt(ssx * ssy);
  let sse = 0;
  for (let i = 0; i < n; i++) {
    const e = y[i] - (intercept + slope * x[i]);
    sse += e * e;
  }
  const sst = ssy;
  const ssr = Math.max(0, sst - sse);
  const rSquared = sst === 0 ? NaN : Math.min(1, Math.max(0, 1 - sse / sst));
  if (n < 3) {
    return {
      ...empty,
      n, missing, intercept, slope, r, rSquared, ssx, ssr, sse, sst, xMean, yMean, df: n - 2,
    };
  }
  const df = n - 2;
  const se = Math.sqrt(sse / df);
  const slopeSe = se / Math.sqrt(ssx);
  const interceptSe = se * Math.sqrt(1 / n + (xMean * xMean) / ssx);
  const slopeT = slopeSe === 0 ? (slope === 0 ? NaN : Math.sign(slope) * Infinity) : slope / slopeSe;
  const interceptT = interceptSe === 0 ? (intercept === 0 ? NaN : Math.sign(intercept) * Infinity) : intercept / interceptSe;
  const slopeP = Number.isFinite(slopeT) ? 2 * (1 - pt(Math.abs(slopeT), df)) : 0;
  const interceptP = Number.isFinite(interceptT) ? 2 * (1 - pt(Math.abs(interceptT), df)) : 0;
  const f = sse === 0 ? Infinity : (ssr / 1) / (sse / df);
  const fP = Number.isFinite(f) ? 1 - pf(f, 1, df) : 0;
  return {
    n, missing, intercept, slope, r, rSquared, se,
    interceptSe, slopeSe, interceptT, slopeT, interceptP, slopeP,
    df, ssx, ssr, sse, sst, f, fP, xMean, yMean,
  };
}

export function predict(fit: LinearFit, x: number): number {
  return fit.intercept + fit.slope * x;
}

export interface RegressionInterval {
  fit: number;
  lower: number;
  upper: number;
  level: number;
}

function requireInference(fit: LinearFit) {
  if (!(fit.n >= 3) || !Number.isFinite(fit.se) || !Number.isFinite(fit.slopeSe)) {
    throw new Error("Regression intervals need at least 3 complete pairs and a varying X variable.");
  }
}

export function slopeInterval(fit: LinearFit, level = 0.95): RegressionInterval {
  requireInference(fit);
  const t = qt(1 - (1 - level) / 2, fit.df);
  return { fit: fit.slope, lower: fit.slope - t * fit.slopeSe, upper: fit.slope + t * fit.slopeSe, level };
}

export function meanResponseInterval(fit: LinearFit, x: number, level = 0.95): RegressionInterval {
  requireInference(fit);
  const yhat = predict(fit, x);
  const t = qt(1 - (1 - level) / 2, fit.df);
  const se = fit.se * Math.sqrt(1 / fit.n + ((x - fit.xMean) ** 2) / fit.ssx);
  return { fit: yhat, lower: yhat - t * se, upper: yhat + t * se, level };
}

export function predictionInterval(fit: LinearFit, x: number, level = 0.95): RegressionInterval {
  requireInference(fit);
  const yhat = predict(fit, x);
  const t = qt(1 - (1 - level) / 2, fit.df);
  const se = fit.se * Math.sqrt(1 + 1 / fit.n + ((x - fit.xMean) ** 2) / fit.ssx);
  return { fit: yhat, lower: yhat - t * se, upper: yhat + t * se, level };
}

export function residuals(pairs: PairedSample, fit: LinearFit): number[] {
  return pairs.x.map((xv, i) => pairs.y[i] - predict(fit, xv));
}

export function correlation(pairs: PairedSample): { r: number; n: number; missing: number } {
  const fit = linearFit(pairs);
  return { r: fit.r, n: pairs.n, missing: pairs.missing };
}
