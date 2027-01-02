import { mulberry32 } from "./rng";
import { summaryMeasures } from "./descriptive";

export interface SamplingDistributionResult {
  proportions: number[];
  mean: number;
  sd: number;
  theoreticalMean: number;
  theoreticalSd: number;
  p: number;
  n: number;
  runs: number;
  seed: number;
}

export function simulateSampleProportions(p: number, n: number, runs: number, seed: number): SamplingDistributionResult {
  if (!(p >= 0 && p <= 1)) throw new Error("Success probability must be from 0 to 1.");
  if (!Number.isInteger(n) || n < 1 || n > 10000) throw new Error("Sample size must be a whole number from 1 to 10000.");
  if (!Number.isInteger(runs) || runs < 1 || runs > 10000) throw new Error("Number of samples must be a whole number from 1 to 10000.");
  if (!Number.isFinite(seed)) throw new Error("Seed must be a number.");
  const rand = mulberry32(Math.trunc(seed));
  const proportions: number[] = [];
  for (let run = 0; run < runs; run++) {
    let successes = 0;
    for (let i = 0; i < n; i++) if (rand() < p) successes += 1;
    proportions.push(successes / n);
  }
  const summary = summaryMeasures({ values: proportions, n: proportions.length, missing: 0, ignoredText: [] });
  return {
    proportions,
    mean: summary.mean,
    sd: summary.sd,
    theoreticalMean: p,
    theoreticalSd: Math.sqrt((p * (1 - p)) / n),
    p,
    n,
    runs,
    seed: Math.trunc(seed),
  };
}
