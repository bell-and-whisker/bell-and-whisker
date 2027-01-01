import { collectNumeric, locatorPercentile, meanAndVariance, sortedCopy } from "./descriptive";
import { mulberry32 } from "./rng";
import { FormulaError } from "./transform";

export type SampleStatistic = "mean" | "median" | "sum";

export interface WhereCondition {
  column: number;
  op: string;
  value: string;
}

export interface DrawSampleRequest {
  columns: string[];
  rows: string[][];
  sampleColumns: number[];
  size: number;
  samples: number;
  seed: number;
  where?: WhereCondition | null;
  statistic?: SampleStatistic;
  statisticColumn?: number;
  statisticName?: string;
}

export interface DrawSampleResult {
  columns: string[];
  rows: string[][];
  seed: number;
  eligible: number;
  stored: string[];
}

export function cellMatches(cell: string, op: string, value: string): boolean {
  const target = Number(value);
  const n = Number(cell);
  const numeric = cell.trim() !== "" && Number.isFinite(n) && Number.isFinite(target);
  if (op === "eq") return cell.trim() === value.trim();
  if (op === "neq") return cell.trim() !== value.trim();
  if (!numeric) return false;
  if (op === "lt") return n < target;
  if (op === "le") return n <= target;
  if (op === "gt") return n > target;
  if (op === "ge") return n >= target;
  return false;
}

export function eligibleRowIndices(rows: string[][], where?: WhereCondition | null): number[] {
  const indices: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (!where || cellMatches(rows[i]?.[where.column] ?? "", where.op, where.value)) indices.push(i);
  }
  return indices;
}

function uniqueName(columns: string[], base: string): string {
  if (!columns.includes(base)) return base;
  let n = 2;
  while (columns.includes(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

function drawIndices(rand: () => number, pool: number[], size: number): number[] {
  const idx = pool.slice();
  for (let i = 0; i < size; i++) {
    const j = i + Math.floor(rand() * (idx.length - i));
    const tmp = idx[i];
    idx[i] = idx[j];
    idx[j] = tmp;
  }
  return idx.slice(0, size);
}

function statisticOf(values: number[], statistic: SampleStatistic): number {
  if (statistic === "sum") return meanAndVariance(values).sum;
  if (statistic === "median") return locatorPercentile(sortedCopy(values), 0.5);
  return meanAndVariance(values).mean;
}

function numericSample(rows: string[][], indices: number[], column: number): number[] {
  const cells = indices.map((i) => rows[i]?.[column] ?? "");
  const sample = collectNumeric(cells);
  if (sample.n !== indices.length) {
    throw new FormulaError("The statistic column needs a number in every sampled row.");
  }
  return sample.values;
}

/** Draw simple random samples and write the result beside the original rows. */
export function drawSamples(request: DrawSampleRequest): DrawSampleResult {
  const size = request.size;
  const samples = request.samples;
  if (!Number.isInteger(size) || size < 1) {
    throw new FormulaError("Sample size must be a whole number of at least 1.");
  }
  if (!Number.isInteger(samples) || samples < 1 || samples > 10000) {
    throw new FormulaError("Number of samples must be a whole number from 1 to 10000.");
  }
  if (!Number.isFinite(request.seed)) throw new FormulaError("Seed must be a number.");
  const pool = eligibleRowIndices(request.rows, request.where);
  if (pool.length === 0) throw new FormulaError("No rows match the Where condition.");
  if (size > pool.length) {
    throw new FormulaError("Sample size must be a whole number from 1 to the number of eligible rows.");
  }

  const seed = Math.trunc(request.seed);
  const rand = mulberry32(seed);
  const columns = request.columns.slice();
  const rows = request.rows.map((row) => row.slice());

  if (samples === 1) {
    if (request.sampleColumns.length === 0) throw new FormulaError("Choose at least one column to sample.");
    const picked = drawIndices(rand, pool, size);
    const stored: string[] = [];
    for (const col of request.sampleColumns) {
      const source = request.columns[col];
      if (source == null) throw new FormulaError("Choose at least one column to sample.");
      const name = uniqueName(columns, `Sample(${source})`);
      columns.push(name);
      stored.push(name);
      for (let r = 0; r < rows.length; r++) rows[r].push("");
      for (let i = 0; i < picked.length; i++) {
        rows[i][columns.length - 1] = request.rows[picked[i]]?.[col] ?? "";
      }
    }
    return { columns, rows, seed, eligible: pool.length, stored };
  }

  const statistic = request.statistic ?? "mean";
  const statisticColumn = request.statisticColumn ?? request.sampleColumns[0];
  if (statisticColumn == null || request.columns[statisticColumn] == null) {
    throw new FormulaError("Choose a numeric column for the stored statistic.");
  }
  const base = request.statisticName?.trim() || statistic;
  const name = uniqueName(columns, base);
  columns.push(name);
  while (rows.length < samples) rows.push(request.columns.map(() => ""));
  for (const row of rows) row.push("");
  for (let s = 0; s < samples; s++) {
    const picked = drawIndices(rand, pool, size);
    const value = statisticOf(numericSample(request.rows, picked, statisticColumn), statistic);
    rows[s][columns.length - 1] = String(value);
  }
  return { columns, rows, seed, eligible: pool.length, stored: [name] };
}

export function freshSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % 1_000_000_000;
}
