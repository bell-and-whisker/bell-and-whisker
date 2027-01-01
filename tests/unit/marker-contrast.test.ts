import { describe, expect, it } from "vitest";

function lum(hex: string): number {
  const n = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}

function contrast(a: string, b: string): number {
  const L1 = lum(a);
  const L2 = lum(b);
  const [hi, lo] = L1 > L2 ? [L1, L2] : [L2, L1];
  return (hi + 0.05) / (lo + 0.05);
}

describe("marker contrast", () => {
  it("keeps the mean and median marks at least 3:1 against the page and uses a halo on bars", () => {
    expect(contrast("#C42B2B", "#ffffff")).toBeGreaterThanOrEqual(3);
    expect(contrast("#1B2A38", "#ffffff")).toBeGreaterThanOrEqual(3);
    expect(contrast("#ffffff", "#1D4B7A")).toBeGreaterThanOrEqual(3);
    expect(contrast("#ffffff", "#007268")).toBeGreaterThanOrEqual(3);
    expect(contrast("#ffffff", "#006B5E")).toBeGreaterThanOrEqual(3);
    expect(contrast("#FF4FD8", "#111622")).toBeGreaterThanOrEqual(3);
    expect(contrast("#FFB800", "#111622")).toBeGreaterThanOrEqual(3);
  });
});
