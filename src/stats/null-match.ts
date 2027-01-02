import { formatNumber } from "../format/number";

function decimalPlaces(text: string): number {
  const match = text.trim().match(/\.(\d+)\s*$/);
  return match ? match[1].length : 0;
}

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function matchesAtEnteredPrecision(enteredText: string, sample: number): boolean {
  const entered = Number(enteredText);
  if (!Number.isFinite(entered) || !Number.isFinite(sample)) return false;
  if (entered === sample) return true;
  const places = decimalPlaces(enteredText);
  if (places < 1 || places > 4) return false;
  return roundTo(sample, places) === roundTo(entered, places);
}

/**
 * True when the hypothesized value is the sample statistic, exactly or after
 * rounding the sample statistic to the 1–4 decimal places used in the entry.
 * For a proportion, a value entered as a percent (62 for 0.62) also matches.
 */
export function hypothesizedMatchesSample(enteredText: string, sample: number, proportion = false): boolean {
  if (matchesAtEnteredPrecision(enteredText, sample)) return true;
  if (!proportion) return false;
  const entered = Number(enteredText);
  if (!Number.isFinite(entered) || entered <= 1 || entered > 100) return false;
  const asProportion = entered / 100;
  if (asProportion === sample) return true;
  const places = decimalPlaces(enteredText);
  const comparePlaces = places === 0 ? 2 : Math.min(4, places + 2);
  return roundTo(sample, Math.min(4, Math.max(1, comparePlaces))) === roundTo(asProportion, Math.min(4, Math.max(1, comparePlaces)))
    || matchesAtEnteredPrecision(String(asProportion), sample);
}

export function nullMatchWarning(enteredText: string, sample: number, kind: "proportion" | "mean"): string {
  const entered = enteredText.trim();
  const shownSample = formatNumber(sample, 6);
  if (kind === "proportion") {
    return `Your hypothesized value (${entered}) is the same as your sample proportion (${shownSample}). The null hypothesis should come from a claim or a known value decided before looking at the data, not from the sample. Testing the sample against itself gives a test statistic near 0 and a P-value near 1, so the test cannot tell you anything.`;
  }
  return `Your hypothesized value (${entered}) is the same as your sample mean (${shownSample}). The null hypothesis should come from a claim or a known value decided before looking at the data, not from the sample. Testing the sample against itself gives a test statistic near 0 and a P-value near 1, so the test cannot tell you anything.`;
}
