import { qnorm } from "./distributions";

export interface PlanningResult {
  critical: number;
  margin?: number;
  sampleSize?: number;
  level: number;
}

function criticalZ(level: number): number {
  if (!(level > 0 && level < 1)) throw new Error("Confidence level must be between 0 and 1.");
  return qnorm(1 - (1 - level) / 2);
}

function positive(value: number, label: string): void {
  if (!(value > 0) || !Number.isFinite(value)) throw new Error(`${label} must be greater than 0.`);
}

/** Margin of error for one mean. Sigma or a planning s both use the z critical value. */
export function meanMargin(sd: number, n: number, level: number): PlanningResult {
  positive(sd, "The standard deviation");
  if (!Number.isInteger(n) || n < 1) throw new Error("Sample size must be a whole number of at least 1.");
  const critical = criticalZ(level);
  return { critical, margin: (critical * sd) / Math.sqrt(n), level };
}

/** Required sample size for one mean, rounded up. */
export function meanSampleSize(sd: number, margin: number, level: number): PlanningResult {
  positive(sd, "The standard deviation");
  positive(margin, "The margin of error");
  const critical = criticalZ(level);
  return { critical, sampleSize: Math.ceil((critical * sd / margin) ** 2), level };
}

/** Margin of error for one proportion. */
export function proportionMargin(p: number, n: number, level: number): PlanningResult {
  if (!(p >= 0 && p <= 1)) throw new Error("The proportion must be from 0 to 1.");
  if (!Number.isInteger(n) || n < 1) throw new Error("Sample size must be a whole number of at least 1.");
  const critical = criticalZ(level);
  return { critical, margin: critical * Math.sqrt((p * (1 - p)) / n), level };
}

/** Required sample size for one proportion, rounded up. Use 0.5 when no estimate is given. */
export function proportionSampleSize(p: number, margin: number, level: number): PlanningResult {
  if (!(p > 0 && p < 1)) throw new Error("The proportion must be between 0 and 1.");
  positive(margin, "The margin of error");
  const critical = criticalZ(level);
  return { critical, sampleSize: Math.ceil(p * (1 - p) * (critical / margin) ** 2), level };
}
