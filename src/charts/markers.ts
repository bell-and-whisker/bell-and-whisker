import { formatTick } from "./format";

export interface MarkerStats {
  mean: number;
  median: number;
  sd: number;
}

export function markerDescription(stats: MarkerStats, markMean: boolean, markMedian: boolean): string {
  if (!markMean && !markMedian) return "";
  const mean = formatTick(stats.mean);
  const median = formatTick(stats.median);
  if (markMean && !markMedian) return ` The mean is ${mean}.`;
  if (!markMean && markMedian) return ` The median is ${median}.`;
  const gap = Math.abs(stats.mean - stats.median);
  if (!(stats.sd > 0) || gap <= 0.1 * stats.sd) {
    return ` The mean, ${mean}, and the median, ${median}, are close.`;
  }
  if (stats.mean > stats.median) {
    return ` The mean, ${mean}, is to the right of the median, ${median}, consistent with right skew.`;
  }
  return ` The mean, ${mean}, is to the left of the median, ${median}, consistent with left skew.`;
}
