export interface BundleFile {
  file: string;
  rawBytes: number;
  gzipBytes: number;
  kind: "css" | "js";
}

export interface BundleMeasurement {
  files: BundleFile[];
  jsGzipBytes: number;
  cssGzipBytes: number;
  totalGzipBytes: number;
}

export interface BundleBudget {
  baselineTotalGzipBytes: number;
  maxGrowth: number;
  maxTotalGzipBytes?: number;
}

export function gzipBytes(buffer: Uint8Array): number;
export function measureInitialBundle(distDir: string): BundleMeasurement;
export function budgetLimit(baselineTotalGzipBytes: number, maxGrowth: number): number;
export function checkBudget(
  measurement: { totalGzipBytes: number },
  budget: BundleBudget,
): { ok: boolean; limit: number; measurement: { totalGzipBytes: number } };
