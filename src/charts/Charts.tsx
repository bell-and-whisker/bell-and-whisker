import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";

export const ChartActionsContext = createContext<ReactNode>(null);
import type { BoxplotStats, HistogramBin, HistogramScale } from "../stats/descriptive";
import { formatEdge, histogramBarValue } from "../stats/descriptive";
import type { LinearFit } from "../stats/regression";
import { clipSegment, PLOT, PLOT_H, PLOT_W } from "./clip";
import { axisTitle, formatTick, regressionEquation } from "./format";
import { markerDescription, type MarkerStats } from "./markers";
import { chart, inlineSvgPaint, SERIES } from "./paint";
import { t } from "../i18n/runtime";
import { formatDisplay, formatPercent, formatPlaces, snapTick } from "../format/number";

export interface ChartTable {
  caption: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

function niceStep(span: number, count: number): number {
  const raw = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(Math.max(raw, 1e-12)));
  const norm = raw / mag;
  const nice = norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1;
  return nice * mag;
}

/** Ticks that lie inside [min, max], using a 1-2-5 step. */
export function ticksInside(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min === max) return [min];
  const step = niceStep(max - min, count);
  const start = Math.ceil((min - step * 1e-9) / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-9 && ticks.length < 12; v += step) {
    ticks.push(snapTick(v));
  }
  if (ticks.length === 0) return [min, max];
  return ticks;
}

export function ChartFrame(props: {
  title: string;
  desc: string;
  alt: string;
  table: ChartTable;
  tableOpen?: boolean;
  children: ReactNode;
}) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const svgRef = useRef<SVGSVGElement>(null);
  const [showTable, setShowTable] = useState(props.tableOpen ?? false);
  const localizedAlt = t(props.alt);
  const [alt, setAlt] = useState(localizedAlt);
  useEffect(() => { setAlt(localizedAlt); }, [localizedAlt]);

  function download(name: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportSvg() {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const desc = clone.querySelector("desc");
    if (desc) desc.textContent = alt;
    inlineSvgPaint(svg, clone);
    download(`${props.title.replace(/[^\w]+/g, "-").toLowerCase()}.svg`, new Blob([clone.outerHTML], { type: "image/svg+xml" }));
  }

  function exportPng(scale: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const desc = clone.querySelector("desc");
    if (desc) desc.textContent = alt;
    const bg = inlineSvgPaint(svg, clone);
    const xml = new XMLSerializer().serializeToString(clone);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640 * scale;
      canvas.height = 372 * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) download(`${props.title.replace(/[^\w]+/g, "-").toLowerCase()}-${scale}x.png`, blob);
      }, "image/png");
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  }

  const figureRef = useRef<HTMLElement>(null);
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const tipLocked = useRef(false);
  const tipOpen = useRef(false);
  const hideTimer = useRef<number | null>(null);

  const marks = () => [...(figureRef.current?.querySelectorAll<SVGElement>("[data-tip]") ?? [])];

  const showTip = (mark: Element) => {
    const text = mark.getAttribute("data-tip");
    const figure = figureRef.current;
    if (!text || !figure) return;
    const box = mark.getBoundingClientRect();
    const host = figure.getBoundingClientRect();
    tipLocked.current = false;
    tipOpen.current = true;
    const x = Math.max(0, Math.min(box.left - host.left, host.width - 300));
    setTip({ text: t(text), x, y: Math.max(36, box.top - host.top) });
  };

  const scheduleHide = () => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (!tipLocked.current) {
        tipOpen.current = false;
        setTip(null);
      }
    }, 120);
  };

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure) return;
    const items = marks();
    items.forEach((mark, index) => {
      if (!mark.hasAttribute("tabindex")) mark.setAttribute("tabindex", index === 0 ? "0" : "-1");
      mark.setAttribute("role", "img");
      mark.setAttribute("aria-label", t(mark.getAttribute("data-tip") ?? ""));
    });
    const onKey = (event: KeyboardEvent) => {
      const current = document.activeElement;
      const list = marks();
      const index = current ? list.indexOf(current as SVGElement) : -1;
      if (event.key === "Escape" && tipOpen.current) {
        tipLocked.current = false;
        tipOpen.current = false;
        setTip(null);
        return;
      }
      if (!current || !figure.contains(current) || index < 0) return;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        const next = list[(index + 1) % list.length];
        list.forEach((mark) => mark.setAttribute("tabindex", "-1"));
        next?.setAttribute("tabindex", "0");
        next?.focus();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = list[(index - 1 + list.length) % list.length];
        list.forEach((mark) => mark.setAttribute("tabindex", "-1"));
        next?.setAttribute("tabindex", "0");
        next?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <figure
      ref={figureRef}
      className="chart-card"
      onPointerOver={(event) => {
        const mark = (event.target as Element | null)?.closest?.("[data-tip]");
        if (mark) showTip(mark);
      }}
      onPointerOut={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && figureRef.current?.contains(next) && ((next as Element).closest?.("[data-tip]") || (next as Element).closest?.(".chart-tooltip"))) return;
        scheduleHide();
      }}
      onFocus={(event) => {
        const mark = (event.target as Element | null)?.closest?.("[data-tip]");
        if (mark) showTip(mark);
      }}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && figureRef.current?.contains(next)) return;
        scheduleHide();
      }}
    >
      <svg ref={svgRef} className="chart" viewBox="0 0 640 372" role="group" aria-labelledby={`${titleId} ${descId}`}>
        <title id={titleId}>{t(props.title)}</title>
        <desc id={descId}>{t(props.desc)}</desc>
        {props.children}
      </svg>
      {tip && (
        <div
          className="chart-tooltip"
          role="tooltip"
          style={{ left: tip.x, top: tip.y }}
          onPointerEnter={() => { tipLocked.current = true; }}
          onPointerLeave={() => { tipLocked.current = false; scheduleHide(); }}
        >
          {tip.text}
        </div>
      )}
      <div className="sr-only" aria-live="polite">{tip?.text ?? ""}</div>
      <div className="btnrow">
        {useContext(ChartActionsContext)}
        <button
          type="button"
          className="secondary"
          onClick={() => {
            void navigator.clipboard.writeText(alt);
          }}
        >
          {t("Copy alt text")}
        </button>
        <button type="button" className="secondary" aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? t("Hide data table") : t("Show data table")}
        </button>
        <button type="button" className="secondary" onClick={exportSvg}>{t("Export SVG")}</button>
        <button type="button" className="secondary" aria-label={t("Export PNG 2x")} onClick={() => exportPng(2)}>{t("PNG 2x")}</button>
        <button type="button" className="secondary" aria-label={t("Export PNG 3x")} onClick={() => exportPng(3)}>{t("PNG 3x")}</button>
      </div>
      {showTable && (
        <div className="tablewrap" tabIndex={0} role="region" aria-label={t(props.table.caption)}>
          <table>
            <caption>{t(props.table.caption)}</caption>
            <thead>
              <tr>
                {props.table.columns.map((c) => (
                  <th key={c} scope="col">{t(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

function Axes(props: {
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  xMap: (v: number) => number;
  yMap: (v: number) => number;
  clipId: string;
}) {
  return (
    <g>
      <defs>
        <clipPath id={props.clipId}>
          <rect x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} />
        </clipPath>
      </defs>
      <rect
        data-plot-area="true"
        x={PLOT.left}
        y={PLOT.top}
        width={PLOT_W}
        height={PLOT_H}
        fill={chart.bg}
      />
      {props.yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={PLOT.left} x2={PLOT.right} y1={props.yMap(t)} y2={props.yMap(t)} stroke={chart.grid} strokeWidth={1} />
          <text data-tick="y" x={PLOT.left - 8} y={props.yMap(t) + 4} textAnchor="end" fontSize={13} fill={chart.axis}>
            {formatTick(t)}
          </text>
        </g>
      ))}
      {props.xTicks.map((t, i) => {
        const x = props.xMap(t);
        const anchor = i === 0 ? "start" : i === props.xTicks.length - 1 ? "end" : "middle";
        return (
          <text key={`x${t}`} data-tick="x" x={x} y={PLOT.bottom + 18} textAnchor={anchor} fontSize={13} fill={chart.axis}>
            {formatTick(t)}
          </text>
        );
      })}
      {props.yTicks.length > 0 && (
        <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      )}
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>
        {props.xLabel}
      </text>
      <text
        x={16}
        y={(PLOT.top + PLOT.bottom) / 2}
        textAnchor="middle"
        fontSize={14}
        fontWeight={700}
        fill={chart.text}
        transform={`rotate(-90 16 ${(PLOT.top + PLOT.bottom) / 2})`}
      >
        {props.yLabel}
      </text>
    </g>
  );
}

function domain(values: number[], pad = 0.06): { min: number; max: number } {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  return { min: lo - span * pad, max: hi + span * pad };
}

function CenterMarkers(props: {
  xMap: (value: number) => number;
  stats?: MarkerStats;
  markMean?: boolean;
  markMedian?: boolean;
}) {
  if (!props.stats || (!props.markMean && !props.markMedian)) return null;
  const meanX = props.xMap(props.stats.mean);
  const medianX = props.xMap(props.stats.median);
  const close = props.markMean && props.markMedian && Math.abs(meanX - medianX) < 140;
  return (
    <g>
      {props.markMean && (
        <g>
          <line x1={meanX} x2={meanX} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.bg} strokeWidth={6} />
          <line data-plot-mark="mean" x1={meanX} x2={meanX} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.mean} strokeWidth={2.5} />
          <polygon data-plot-mark="mean-cap" points={`${meanX},${PLOT.top - 7} ${meanX + 6},${PLOT.top} ${meanX},${PLOT.top + 7} ${meanX - 6},${PLOT.top}`} fill={chart.mean} stroke={chart.bg} strokeWidth={1.5} />
          <rect x={(close ? meanX - 8 : meanX) - (close ? 78 : 39)} y={PLOT.top - 24} width={78} height={16} rx={3} fill={chart.bg} />
          <text x={close ? meanX - 8 : meanX} y={PLOT.top - 10} textAnchor={close ? "end" : "middle"} fontSize={13} fill={chart.mean}>Mean {formatTick(props.stats.mean)}</text>
        </g>
      )}
      {props.markMedian && (
        <g>
          <line x1={medianX} x2={medianX} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.bg} strokeWidth={6} strokeDasharray="6 4" />
          <line data-plot-mark="median" x1={medianX} x2={medianX} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.median} strokeWidth={2.5} strokeDasharray="6 4" />
          <circle data-plot-mark="median-cap" cx={medianX} cy={PLOT.top} r={5.5} fill={chart.bg} stroke={chart.median} strokeWidth={2.5} />
          <rect x={(close ? medianX + 8 : medianX) - (close ? 0 : 46)} y={(close ? PLOT.top + 28 : PLOT.top - 10) - 13} width={92} height={16} rx={3} fill={chart.bg} />
          <text x={close ? medianX + 8 : medianX} y={close ? PLOT.top + 28 : PLOT.top - 10} textAnchor={close ? "start" : "middle"} fontSize={13} fill={chart.median}>Median {formatTick(props.stats.median)}</text>
        </g>
      )}
    </g>
  );
}

export interface GraphLabels {
  title?: string;
  x?: string;
  y?: string;
}

function chosen(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function HistogramChart(props: { column: string; bins: HistogramBin[]; n: number; values?: number[]; scale?: HistogramScale; stats?: MarkerStats; markMean?: boolean; markMedian?: boolean; labels?: GraphLabels }) {
  const distinctValues = props.values ? new Set(props.values).size : props.n;
  if (props.n < 2 || distinctValues < 2) {
    return (
      <p className="note" role="status">Histogram requires at least 2 distinct values.</p>
    );
  }
  const scale = props.scale ?? "frequency";
  const heights = props.bins.map((b) => histogramBarValue(b, scale));
  const maxCount = Math.max(scale === "frequency" ? 1 : 0, ...heights, scale === "frequency" ? 1 : 0.0001);
  const xMin = props.bins[0]?.start ?? 0;
  const xMax = props.bins[props.bins.length - 1]?.end ?? 1;
  const yTicks = ticksInside(0, maxCount * 1.08, 5).filter((t) => t >= 0);
  const yMax = Math.max(maxCount * 1.15, yTicks[yTicks.length - 1] ?? 0, maxCount + (scale === "frequency" ? 1 : 0.05));
  const xMap = (v: number) => PLOT.left + ((v - xMin) / (xMax - xMin || 1)) * PLOT_W;
  const yMap = (v: number) => PLOT.bottom - (v / (yMax || 1)) * PLOT_H;
  const clipId = `clip-hist-${props.column.replace(/\W/g, "")}-${props.n}-${props.bins[0]?.start ?? 0}`;
  const title = chosen(props.labels?.title, `Histogram of ${axisTitle(props.column)}`);
  const tallest = Math.max(0, ...heights);
  const scaleWord = scale === "relative" ? "relative frequency" : scale === "density" ? "density" : "frequency";
  const tallestText = scale === "frequency" ? String(tallest) : formatPlaces(tallest, 3);
  const desc = `${props.n} values in ${props.bins.length} bins. Bars show ${scaleWord}. Tallest bar is ${tallestText}.${markerDescription(props.stats ?? { mean: 0, median: 0, sd: 0 }, !!props.markMean, !!props.markMedian)}`;
  const yLabel = chosen(props.labels?.y, scale === "relative" ? "Relative frequency" : scale === "density" ? "Density" : "Frequency");
  return (
    <ChartFrame
      key={`${props.column}-${props.n}-${xMin}-${xMax}`}
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Histogram bins for ${axisTitle(props.column)}`,
        columns: ["Bin", "Frequency", "Relative frequency", "Density"],
        rows: props.bins.map((b) => [`[${formatEdge(b.start)} to ${formatEdge(b.end)})`, b.count, formatPlaces(b.relative, 3), formatPlaces(histogramBarValue(b, "density"), 4)]),
      }}
    >
      <Axes
        xTicks={ticksInside(xMin, xMax, 6)}
        yTicks={yTicks}
        xLabel={chosen(props.labels?.x, axisTitle(props.column))}
        yLabel={yLabel}
        xMap={xMap}
        yMap={yMap}
        clipId={clipId}
      />
      <g clipPath={`url(#${clipId})`}>
        {props.bins.map((b) => {
          const x = xMap(b.start);
          const w = Math.max(1, xMap(b.end) - x);
          const y = yMap(histogramBarValue(b, scale));
          return (
            <rect
              key={b.label}
              data-plot-mark="bar"
              data-tip={`Class ${formatEdge(b.start)} to ${formatEdge(b.end)}: count ${b.count}, relative frequency ${formatPlaces(b.relative, 3)} (${formatPercent(b.relative, 1)}).`}
              x={x}
              y={y}
              width={w}
              height={Math.max(0, PLOT.bottom - y)}
              fill={chart.series1}
              stroke={chart.bg}
              strokeWidth={2.25}
            />
          );
        })}
      </g>
      <CenterMarkers xMap={xMap} stats={props.stats} markMean={props.markMean} markMedian={props.markMedian} />
    </ChartFrame>
  );
}

export function BoxplotChart(props: { column: string; stats: BoxplotStats; labels?: GraphLabels }) {
  const s = props.stats;
  const vals = [s.whiskerLow, s.whiskerHigh, ...s.outliers, s.min, s.max];
  const d = domain(vals, 0.08);
  const xMap = (v: number) => PLOT.left + ((v - d.min) / (d.max - d.min || 1)) * PLOT_W;
  const y = (PLOT.top + PLOT.bottom) / 2;
  const clipId = `clip-box-${props.column.replace(/\W/g, "")}`;
  const title = chosen(props.labels?.title, `Boxplot of ${axisTitle(props.column)}`);
  const desc = `Boxplot of ${axisTitle(props.column)}: n = ${s.n}, minimum ${formatTick(s.min)}, Q1 ${formatTick(s.q1)}, median ${formatTick(s.median)}, Q3 ${formatTick(s.q3)}, maximum ${formatTick(s.max)}. Whiskers run from ${formatTick(s.whiskerLow)} to ${formatTick(s.whiskerHigh)}. ${s.outliers.length} outlier${s.outliers.length === 1 ? "" : "s"} marked with open circles.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Five-number summary and fences for ${axisTitle(props.column)}`,
        columns: ["Statistic", "Value"],
        rows: [
          ["n", s.n],
          ["Min", formatTick(s.min)],
          ["Q1", formatTick(s.q1)],
          ["Median", formatTick(s.median)],
          ["Q3", formatTick(s.q3)],
          ["Max", formatTick(s.max)],
          ["IQR", formatTick(s.iqr)],
          ["Lower whisker", formatTick(s.whiskerLow)],
          ["Upper whisker", formatTick(s.whiskerHigh)],
          ["Outliers", s.outliers.length ? s.outliers.map(formatTick).join(", ") : "None"],
        ],
      }}
    >
      <Axes
        xTicks={ticksInside(d.min, d.max, 6)}
        yTicks={[]}
        xLabel={chosen(props.labels?.x, axisTitle(props.column))}
        yLabel={props.labels?.y?.trim() ?? ""}
        xMap={xMap}
        yMap={() => y}
        clipId={clipId}
      />
      <g clipPath={`url(#${clipId})`}>
        <line data-plot-mark="whisker" x1={xMap(s.whiskerLow)} x2={xMap(s.q1)} y1={y} y2={y} stroke={chart.axis} strokeWidth={2.25} />
        <line data-plot-mark="whisker" x1={xMap(s.q3)} x2={xMap(s.whiskerHigh)} y1={y} y2={y} stroke={chart.axis} strokeWidth={2.25} />
        <line x1={xMap(s.whiskerLow)} x2={xMap(s.whiskerLow)} y1={y - 16} y2={y + 16} stroke={chart.axis} strokeWidth={2.25} />
        <line x1={xMap(s.whiskerHigh)} x2={xMap(s.whiskerHigh)} y1={y - 16} y2={y + 16} stroke={chart.axis} strokeWidth={2.25} />
        <rect data-plot-mark="box" data-tip={`Five-number summary: minimum ${formatTick(s.min)}, Q1 ${formatTick(s.q1)}, median ${formatTick(s.median)}, Q3 ${formatTick(s.q3)}, maximum ${formatTick(s.max)}. Outliers: ${s.outliers.length ? s.outliers.map(formatTick).join(", ") : "none"}.`} x={xMap(s.q1)} y={y - 36} width={Math.max(1, xMap(s.q3) - xMap(s.q1))} height={72} fill={chart.shadeFill} stroke={chart.series2} strokeWidth={2.25} />
        <line x1={xMap(s.median)} x2={xMap(s.median)} y1={y - 36} y2={y + 36} stroke={chart.series1} strokeWidth={3} />
        {s.outliers.map((v, i) => (
          <circle key={`${v}-${i}`} data-plot-mark="outlier" data-tip={`Outlier ${formatTick(v)}. Five-number summary: minimum ${formatTick(s.min)}, Q1 ${formatTick(s.q1)}, median ${formatTick(s.median)}, Q3 ${formatTick(s.q3)}, maximum ${formatTick(s.max)}.`} cx={xMap(v)} cy={y} r={5} fill={chart.bg} stroke={chart.series3} strokeWidth={2.25} />
        ))}
      </g>
      <text x={PLOT.left} y={28} fontSize={13} fill={chart.axis}>Box = Q1 to Q3 · line = median · open circles = outliers</text>
    </ChartFrame>
  );
}

export function DotplotChart(props: { column: string; values: number[]; rows?: number[]; stats?: MarkerStats; markMean?: boolean; markMedian?: boolean; labels?: GraphLabels }) {
  const values = props.values;
  const d = domain(values, 0.06);
  const xMap = (v: number) => PLOT.left + ((v - d.min) / (d.max - d.min || 1)) * PLOT_W;
  const stacks = new Map<number, number>();
  const dots = values.map((v) => {
    const k = stacks.get(v) ?? 0;
    stacks.set(v, k + 1);
    return { v, k };
  });
  const maxStack = Math.max(1, ...stacks.values());
  const clipId = `clip-dot-${props.column.replace(/\W/g, "")}`;
  const title = chosen(props.labels?.title, `Dotplot of ${axisTitle(props.column)}`);
  const desc = `Dotplot of ${values.length} values of ${axisTitle(props.column)}, ranging from ${formatTick(Math.min(...values))} to ${formatTick(Math.max(...values))}. Each dot is one observation; stacked dots share the same value.${markerDescription(props.stats ?? { mean: 0, median: 0, sd: 0 }, !!props.markMean, !!props.markMedian)}`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Dotplot values for ${axisTitle(props.column)}`,
        columns: ["Value", "Count"],
        rows: [...stacks.entries()].sort((a, b) => a[0] - b[0]).map(([v, c]) => [formatTick(v), c]),
      }}
    >
      <Axes
        xTicks={ticksInside(d.min, d.max, 6)}
        yTicks={[]}
        xLabel={chosen(props.labels?.x, axisTitle(props.column))}
        yLabel={props.labels?.y?.trim() ?? ""}
        xMap={xMap}
        yMap={() => PLOT.bottom}
        clipId={clipId}
      />
      <g clipPath={`url(#${clipId})`}>
        {dots.map((dot, i) => (
          <circle
            key={i}
            data-plot-mark="dot"
            data-tip={`${axisTitle(props.column)} ${formatTick(dot.v)}, row ${props.rows?.[i] ?? i + 1}.`}
            cx={xMap(dot.v)}
            cy={PLOT.bottom - 12 - dot.k * Math.min(14, (PLOT_H - 24) / maxStack)}
            r={4.5}
            fill={chart.series1}
            stroke={chart.bg}
          />
        ))}
      </g>
      <CenterMarkers xMap={xMap} stats={props.stats} markMean={props.markMean} markMedian={props.markMedian} />
    </ChartFrame>
  );
}

export function BarChart(props: { column: string; labels: string[]; counts: number[]; graphLabels?: GraphLabels }) {
  const max = Math.max(1, ...props.counts);
  const yTicks = ticksInside(0, max * 1.08, 5).filter((t) => t >= 0);
  const yMax = Math.max(max, yTicks[yTicks.length - 1] ?? max);
  const yMap = (v: number) => PLOT.bottom - (v / (yMax || 1)) * PLOT_H;
  const slot = PLOT_W / Math.max(1, props.labels.length);
  const clipId = `clip-bar-${props.column.replace(/\W/g, "")}`;
  const title = chosen(props.graphLabels?.title, `Bar chart of ${axisTitle(props.column)}`);
  const desc = `Bar chart of ${axisTitle(props.column)} with ${props.labels.length} categories. Bar height is the count. Each bar is labeled with its category.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Counts for ${axisTitle(props.column)}`,
        columns: ["Category", "Count"],
        rows: props.labels.map((l, i) => [l, props.counts[i]]),
      }}
    >
      <Axes
        xTicks={[]}
        yTicks={yTicks}
        xLabel={chosen(props.graphLabels?.x, axisTitle(props.column))}
        yLabel={chosen(props.graphLabels?.y, "Count")}
        xMap={() => PLOT.left}
        yMap={yMap}
        clipId={clipId}
      />
      <g clipPath={`url(#${clipId})`}>
        {props.labels.map((lab, i) => {
          const x = PLOT.left + i * slot + slot * 0.18;
          const w = slot * 0.64;
          const y = yMap(props.counts[i]);
          return (
            <g key={lab}>
              <rect data-plot-mark="bar" data-tip={`${lab}: count ${props.counts[i]}, ${formatPercent((props.counts[i] ?? 0) / Math.max(1, props.counts.reduce((sum, n) => sum + n, 0)), 1)}.`} x={x} y={y} width={w} height={Math.max(0, PLOT.bottom - y)} fill={chart.series2} stroke={chart.axis} strokeWidth={2.25} />
              <text x={x + w / 2} y={PLOT.bottom + 18} textAnchor="middle" fontSize={13} fill={chart.axis}>
                {lab.length > 12 ? `${lab.slice(0, 11)}…` : lab}
              </text>
            </g>
          );
        })}
      </g>
    </ChartFrame>
  );
}

const PIE_PATTERNS = ["hatch", "dots", "cross", "dash", "grid", "diag", "rings", "solid"] as const;

function piePattern(kind: (typeof PIE_PATTERNS)[number], id: string) {
  if (kind === "solid") {
    return (
      <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill={chart.pattern} fillOpacity="0.18" />
      </pattern>
    );
  }
  if (kind === "dots") {
    return (
      <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.3" fill={chart.pattern} />
      </pattern>
    );
  }
  if (kind === "cross") {
    return (
      <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 4 H8 M4 0 V8" stroke={chart.pattern} strokeWidth="1.2" />
      </pattern>
    );
  }
  if (kind === "dash") {
    return (
      <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 2 H5 M3 6 H8" stroke={chart.pattern} strokeWidth="1.3" />
      </pattern>
    );
  }
  if (kind === "grid") {
    return (
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0 H6 V6" fill="none" stroke={chart.pattern} strokeWidth="1" />
      </pattern>
    );
  }
  if (kind === "diag") {
    return (
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0 L6 6" stroke={chart.pattern} strokeWidth="1.4" />
      </pattern>
    );
  }
  if (kind === "rings") {
    return (
      <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
        <circle cx="4" cy="4" r="2.4" fill="none" stroke={chart.pattern} strokeWidth="1.1" />
      </pattern>
    );
  }
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M0 6 L6 0" stroke={chart.pattern} strokeWidth="1.4" />
    </pattern>
  );
}

export function PieChart(props: { column: string; labels: string[]; counts: number[]; graphLabels?: GraphLabels }) {
  const uid = useId().replace(/:/g, "");
  const total = props.counts.reduce((s, v) => s + v, 0) || 1;
  const cx = 230;
  const cy = 186;
  const r = 112;
  let angle = -Math.PI / 2;
  const slices = props.labels.map((lab, i) => {
    const frac = props.counts[i] / total;
    const start = angle;
    const end = angle + frac * Math.PI * 2;
    angle = end;
    const large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    return { lab, i, frac, path: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z` };
  });
  const title = chosen(props.graphLabels?.title, `Pie chart of ${axisTitle(props.column)}`);
  const desc = `Pie chart of ${axisTitle(props.column)}. Slice size is the share of ${total} observations. Each slice is named in the legend, and patterns distinguish slices in addition to color.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Pie chart shares for ${axisTitle(props.column)}`,
        columns: ["Category", "Count", "Percent"],
        rows: props.labels.map((l, i) => [l, props.counts[i], formatPercent(props.counts[i] / total, 1)]),
      }}
    >
      <defs>
        {props.labels.map((_, i) => piePattern(PIE_PATTERNS[i % PIE_PATTERNS.length], `${uid}-pie-${i}`))}
      </defs>
      {slices.map((s) => (
        <g key={s.lab}>
          <path
            data-plot-mark="slice"
            data-pattern={PIE_PATTERNS[s.i % PIE_PATTERNS.length]}
            d={s.path}
            data-tip={`${s.lab}: count ${props.counts[s.i]}, ${formatPercent(s.frac, 1)}.`}
            fill={SERIES[s.i % SERIES.length]}
            stroke={chart.pattern}
            strokeWidth={2.25}
          />
          <path d={s.path} fill={`url(#${uid}-pie-${s.i})`} opacity={0.7} pointerEvents="none" />
        </g>
      ))}
      <g transform="translate(400 78)">
        {props.labels.map((lab, i) => (
          <g key={lab} transform={`translate(0 ${i * 24})`}>
            <rect data-legend-swatch={PIE_PATTERNS[i % PIE_PATTERNS.length]} width={14} height={14} fill={SERIES[i % SERIES.length]} stroke={chart.axis} />
            <rect width={14} height={14} fill={`url(#${uid}-pie-${i})`} stroke={chart.axis} />
            <text x={20} y={12} fontSize={13} fill={chart.axis}>{`${lab} (${formatPercent(props.counts[i] / total, 1)})`}</text>
          </g>
        ))}
      </g>
    </ChartFrame>
  );
}


export function ScatterChart(props: {
  xName: string;
  yName: string;
  x: number[];
  y: number[];
  fit?: LinearFit | null;
  baseline?: number;
  titleOverride?: string;
  rows?: number[];
  labels?: GraphLabels;
  groups?: string[];
  groupName?: string;
}) {
  const xd = domain(props.x, 0.08);
  const yd = domain(props.y, 0.08);
  const xMap = (v: number) => PLOT.left + ((v - xd.min) / (xd.max - xd.min || 1)) * PLOT_W;
  const yMap = (v: number) => PLOT.bottom - ((v - yd.min) / (yd.max - yd.min || 1)) * PLOT_H;
  const fit = props.fit;
  const equation = fit && Number.isFinite(fit.slope) ? regressionEquation(fit.intercept, fit.slope, fit.r) : "";
  const title = props.titleOverride
    ?? chosen(props.labels?.title, fit
      ? `Scatterplot of ${axisTitle(props.yName)} versus ${axisTitle(props.xName)} with fitted line`
      : `Scatterplot of ${axisTitle(props.yName)} versus ${axisTitle(props.xName)}`);
  const groupLabels = props.groups ? [...new Set(props.groups)] : [];
  const desc = props.titleOverride
    ? `${props.titleOverride}. ${props.x.length} points. The horizontal line marks a residual of 0.`
    : fit
      ? `Scatterplot of ${props.x.length} points. Fitted line ${equation}.`
      : groupLabels.length
        ? `Scatterplot of ${props.x.length} points of ${axisTitle(props.yName)} versus ${axisTitle(props.xName)}. Groups: ${groupLabels.join(", ")}.`
        : `Scatterplot of ${props.x.length} points of ${axisTitle(props.yName)} versus ${axisTitle(props.xName)}.`;
  const clipId = `clip-scatter-${useId().replace(/:/g, "")}`;
  const rawLine = fit && Number.isFinite(fit.slope)
    ? {
        x1: xMap(xd.min),
        y1: yMap(fit.intercept + fit.slope * xd.min),
        x2: xMap(xd.max),
        y2: yMap(fit.intercept + fit.slope * xd.max),
      }
    : null;
  const line = rawLine ? clipSegment(rawLine.x1, rawLine.y1, rawLine.x2, rawLine.y2) : null;
  const base = props.baseline !== undefined && props.baseline >= yd.min && props.baseline <= yd.max
    ? yMap(props.baseline)
    : null;
  const figure = (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Paired values for ${axisTitle(props.yName)} versus ${axisTitle(props.xName)}`,
        columns: props.groups ? [axisTitle(props.xName), axisTitle(props.yName), props.groupName ?? "Group"] : [axisTitle(props.xName), axisTitle(props.yName)],
        rows: props.x.slice(0, 200).map((xv, i) => {
          const yv = props.y[i];
          const xText = Number.isFinite(xv) ? formatDisplay(xv, 4) : "—";
          const yText = Number.isFinite(yv) ? formatDisplay(yv ?? NaN, 4) : "—";
          return props.groups ? [xText, yText, props.groups[i] ?? ""] : [xText, yText];
        }),
      }}
    >
      <Axes
        xTicks={ticksInside(xd.min, xd.max, 6)}
        yTicks={ticksInside(yd.min, yd.max, 5)}
        xLabel={chosen(props.labels?.x, axisTitle(props.xName))}
        yLabel={chosen(props.labels?.y, axisTitle(props.yName))}
        xMap={xMap}
        yMap={yMap}
        clipId={clipId}
      />
      <g clipPath={`url(#${clipId})`}>
        {props.x.map((xv, i) => {
          const group = props.groups?.[i] ?? "";
          const groupIndex = group ? Math.max(0, groupLabels.indexOf(group)) : 0;
          const tip = `${axisTitle(props.xName)} ${formatTick(xv)}, ${axisTitle(props.yName)} ${formatTick(props.y[i] ?? 0)}, row ${props.rows?.[i] ?? i + 1}${group ? `, ${props.groupName ?? "group"} ${group}` : ""}.`;
          return <ScatterMark key={i} cx={xMap(xv)} cy={yMap(props.y[i])} shape={groupIndex} fill={SERIES[groupIndex % SERIES.length]} tip={tip} />;
        })}
        {line && (
          <line
            data-fit-line="true"
            data-tip={equation}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={chart.series2}
            strokeWidth={2.5}
          />
        )}
        {base !== null && (
          <line data-baseline="true" x1={PLOT.left} y1={base} x2={PLOT.left + PLOT_W} y2={base} stroke={chart.series3} strokeWidth={2.25} />
        )}
      </g>
      {equation && (
        <g>
          <rect x={PLOT.left + 12} y={6} width={292} height={26} rx={6} fill={chart.bg} stroke={chart.series2} />
          <text x={PLOT.left + 158} y={24} textAnchor="middle" fontSize={13} fontWeight={700} fill={chart.series2}>
            {equation}
          </text>
        </g>
      )}
    </ChartFrame>
  );
  if (groupLabels.length === 0) return figure;
  return (
    <>
      {figure}
      <ul className="chart-legend" aria-label={`Legend for ${props.groupName ?? "group"}`}>
        {groupLabels.map((label, index) => (
          <li key={label}>
            <svg width="16" height="16" aria-hidden="true" viewBox="0 0 16 16">
              <ScatterMark cx={8} cy={8} shape={index} fill={SERIES[index % SERIES.length]} tip="" />
            </svg>
            <span lang="en">{label}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function ScatterMark(props: { cx: number; cy: number; shape: number; fill: string; tip: string }) {
  const common = props.tip
    ? { "data-plot-mark": "point", "data-tip": props.tip, fill: props.fill, stroke: chart.bg, strokeWidth: 1.25 }
    : { fill: props.fill, stroke: chart.bg, strokeWidth: 1.25 };
  const shape = props.shape % 6;
  if (shape === 1) return <rect {...common} x={props.cx - 4} y={props.cy - 4} width={8} height={8} />;
  if (shape === 2) return <polygon {...common} points={`${props.cx},${props.cy - 5} ${props.cx + 5},${props.cy + 4} ${props.cx - 5},${props.cy + 4}`} />;
  if (shape === 3) return <polygon {...common} points={`${props.cx},${props.cy - 5} ${props.cx + 5},${props.cy} ${props.cx},${props.cy + 5} ${props.cx - 5},${props.cy}`} />;
  if (shape === 4) return <path {...common} d={`M ${props.cx - 5} ${props.cy} H ${props.cx + 5} M ${props.cx} ${props.cy - 5} V ${props.cy + 5}`} fill="none" stroke={props.fill} strokeWidth={2.25} />;
  if (shape === 5) return <path {...common} d={`M ${props.cx - 4} ${props.cy - 4} L ${props.cx + 4} ${props.cy + 4} M ${props.cx + 4} ${props.cy - 4} L ${props.cx - 4} ${props.cy + 4}`} fill="none" stroke={props.fill} strokeWidth={2.25} />;
  return <circle {...common} cx={props.cx} cy={props.cy} r={4} />;
}
