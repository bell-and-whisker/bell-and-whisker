import { mulberry32 } from "./rng";
import { FormulaError } from "./transform";

function checkCount(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 100000) {
    throw new FormulaError("Count must be a whole number from 1 to 100000.");
  }
}

function checkSeed(seed: number) {
  if (!Number.isFinite(seed)) throw new FormulaError("Seed must be a number.");
}

/** Binomial counts: each value is the number of successes in n independent trials. */
export function binomialColumn(count: number, n: number, p: number, seed: number): string[] {
  checkCount(count);
  checkSeed(seed);
  if (!Number.isInteger(n) || n < 1 || n > 10000) {
    throw new FormulaError("Number of trials must be a whole number from 1 to 10000.");
  }
  if (!(p >= 0 && p <= 1)) throw new FormulaError("Success probability must be from 0 to 1.");
  const rand = mulberry32(Math.trunc(seed));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let successes = 0;
    for (let trial = 0; trial < n; trial++) if (rand() < p) successes += 1;
    out.push(String(successes));
  }
  return out;
}

/** Discrete uniform integers from minimum through maximum, inclusive. */
export function discreteUniformColumn(count: number, min: number, max: number, seed: number): string[] {
  checkCount(count);
  checkSeed(seed);
  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    throw new FormulaError("Minimum and maximum must be whole numbers.");
  }
  if (max < min) throw new FormulaError("Maximum must be at least the minimum.");
  const span = max - min + 1;
  if (span > 1_000_000) throw new FormulaError("The range from minimum to maximum is too large.");
  const rand = mulberry32(Math.trunc(seed));
  return Array.from({ length: count }, () => String(min + Math.floor(rand() * span)));
}
