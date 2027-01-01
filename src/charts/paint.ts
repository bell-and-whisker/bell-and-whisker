/** Theme paint tokens. Values stay as CSS variables so Office and Club can restyle charts. */
export const chart = {
  bg: "var(--chart-bg)",
  grid: "var(--chart-grid)",
  axis: "var(--chart-axis)",
  text: "var(--text)",
  series1: "var(--chart-1)",
  series2: "var(--chart-2)",
  series3: "var(--chart-3)",
  series4: "var(--chart-4)",
  series5: "var(--chart-5)",
  series6: "var(--chart-6)",
  mean: "var(--mean-mark)",
  median: "var(--median-mark)",
  shadeFill: "var(--shade-fill)",
  shadeStroke: "var(--shade-stroke)",
  criticalFill: "var(--critical-fill)",
  criticalStroke: "var(--critical-stroke)",
  pattern: "var(--chart-pattern)",
} as const;

export const SERIES = [chart.series1, chart.series2, chart.series3, chart.series4, chart.series5, chart.series6];

const VAR = /var\((--[a-zA-Z0-9-]+)(?:,\s*([^)]+))?\)/g;

export function resolveCssValue(value: string, host: Element): string {
  return value.replace(VAR, (_match, name: string, fallback?: string) => {
    const fromHost = getComputedStyle(host).getPropertyValue(name).trim();
    const fromRoot = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return fromHost || fromRoot || fallback?.trim() || "";
  });
}

/** Bake computed theme colors into a cloned SVG so PNG and SVG downloads match the active theme. */
export function inlineSvgPaint(source: SVGSVGElement, clone: SVGSVGElement): string {
  const sourceNodes = [source, ...source.querySelectorAll("*")];
  const cloneNodes = [clone, ...clone.querySelectorAll("*")];
  cloneNodes.forEach((node, index) => {
    const live = sourceNodes[index];
    if (!(node instanceof Element) || !(live instanceof Element)) return;
    for (const attr of ["fill", "stroke"] as const) {
      const raw = node.getAttribute(attr);
      if (!raw || raw === "none" || raw.startsWith("url(")) continue;
      if (raw.includes("var(")) node.setAttribute(attr, resolveCssValue(raw, live));
    }
  });
  const bg = resolveCssValue(chart.bg, source) || "#ffffff";
  clone.style.background = bg;
  return bg;
}
