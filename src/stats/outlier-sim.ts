import { mulberry32 } from "./rng";
import { collectNumeric, summaryMeasures } from "./descriptive";
import { collectPairs, linearFit, type LinearFit } from "./regression";

export interface OutlierPreset {
  id: string;
  label: string;
  seed: number;
}

export const OUTLIER_PRESETS: OutlierPreset[] = [
  { id: "scores", label: "Class scores", seed: 2027 },
  { id: "trips", label: "Trip minutes", seed: 11 },
];

function sampleAround(seed: number, n: number, center: number, spread: number): number[] {
  const rand = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const u = rand() + rand() + rand() - 1.5;
    return Math.round((center + u * spread) * 10) / 10;
  });
}

export function dotplotPreset(preset: OutlierPreset): { fixed: number[]; start: number; min: number; max: number } {
  const center = preset.id === "trips" ? 22 : 78;
  const fixed = sampleAround(preset.seed, 14, center, preset.id === "trips" ? 6 : 5);
  return { fixed, start: center, min: center - 30, max: center + 40 };
}

export function scatterPreset(preset: OutlierPreset): { x: number[]; y: number[]; startX: number; startY: number; xMin: number; xMax: number; yMin: number; yMax: number } {
  const rand = mulberry32(preset.seed + 99);
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < 12; i++) {
    const xv = Math.round((2 + i * 0.7 + rand() * 0.3) * 10) / 10;
    const yv = Math.round((8 + xv * 1.6 + (rand() - 0.5) * 1.4) * 10) / 10;
    x.push(xv);
    y.push(yv);
  }
  const xMax = 12;
  return { x, y, startX: xMax, startY: 18, xMin: 1, xMax, yMin: 4, yMax: 36 };
}

export function dotplotStats(values: number[]): { mean: number; median: number; sd: number } {
  const stats = summaryMeasures(collectNumeric(values.map(String)));
  return { mean: stats.mean, median: stats.median, sd: stats.sd };
}

export function scatterFit(x: number[], y: number[]): LinearFit {
  return linearFit(collectPairs(x, y));
}
