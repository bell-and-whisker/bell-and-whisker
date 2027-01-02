/** Theme paint tokens. SVG attributes keep the CSS variable so Office and Club restyle without a redraw. */

const TOKEN = {
  bg: "--chart-bg",
  grid: "--chart-grid",
  axis: "--chart-axis",
  text: "--text",
  series1: "--chart-1",
  series2: "--chart-2",
  series3: "--chart-3",
  series4: "--chart-4",
  series5: "--chart-5",
  series6: "--chart-6",
  mean: "--mean-mark",
  median: "--median-mark",
  shadeFill: "--shade-fill",
  shadeStroke: "--shade-stroke",
  criticalFill: "--critical-fill",
  criticalStroke: "--critical-stroke",
  pattern: "--chart-pattern",
} as const;

type ChartKey = keyof typeof TOKEN;

function cssVar(name: string): string {
  return `var(${name})`;
}

/** Attribute values stay as var() so computed colors match the active theme stylesheet. */
export const chart = {
  bg: cssVar(TOKEN.bg),
  grid: cssVar(TOKEN.grid),
  axis: cssVar(TOKEN.axis),
  text: cssVar(TOKEN.text),
  series1: cssVar(TOKEN.series1),
  series2: cssVar(TOKEN.series2),
  series3: cssVar(TOKEN.series3),
  series4: cssVar(TOKEN.series4),
  series5: cssVar(TOKEN.series5),
  series6: cssVar(TOKEN.series6),
  mean: cssVar(TOKEN.mean),
  median: cssVar(TOKEN.median),
  shadeFill: cssVar(TOKEN.shadeFill),
  shadeStroke: cssVar(TOKEN.shadeStroke),
  criticalFill: cssVar(TOKEN.criticalFill),
  criticalStroke: cssVar(TOKEN.criticalStroke),
  pattern: cssVar(TOKEN.pattern),
} as const;

export const SERIES = [chart.series1, chart.series2, chart.series3, chart.series4, chart.series5, chart.series6];

export type ComputedChartPaint = Record<ChartKey, string>;

function readToken(name: string, host: Element = document.documentElement): string {
  const fromHost = getComputedStyle(host).getPropertyValue(name).trim();
  if (fromHost) return fromHost;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Read the active theme's chart colors from styles.css custom properties. */
export function readChartPaint(host: Element = document.documentElement): ComputedChartPaint {
  const next = {} as ComputedChartPaint;
  for (const key of Object.keys(TOKEN) as ChartKey[]) next[key] = readToken(TOKEN[key], host);
  return next;
}

let computedPaint: ComputedChartPaint | null = null;

export function refreshChartPaint(): ComputedChartPaint {
  computedPaint = readChartPaint();
  return computedPaint;
}

export function computedChartPaint(): ComputedChartPaint {
  return computedPaint ?? refreshChartPaint();
}

if (typeof document !== "undefined") {
  const start = () => {
    refreshChartPaint();
    const observer = new MutationObserver(() => {
      refreshChartPaint();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}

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
  const bg = resolveCssValue(chart.bg, source) || computedChartPaint().bg;
  clone.style.background = bg;
  return bg;
}
