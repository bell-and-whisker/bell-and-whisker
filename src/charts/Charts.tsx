import { useId, useMemo, useState, type ReactNode } from "react";
import type { BoxplotStats, HistogramBin } from "../stats/descriptive";
import type { LinearFit } from "../stats/regression";

const NAVY = "#1F4E79";
const TEAL = "#00695C";
const AMBER = "#9A5B00";
const SLATE = "#263238";
const GRID = "#D0DAE0";

export interface ChartTable {
  caption: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
    const v = Number.isFinite(min) ? min : 0;
    return [v - 1, v, v + 1];
  }
  const span = max - min;
  const step0 = span / Math.max(1, count - 1);
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5 && ticks.length < 12; v += step) ticks.push(Number(v.toPrecision(8)));
  return ticks;
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 10000) return `${Number((n / 1000).toPrecision(4))}k`;
  if (Math.abs(n) >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return Number(n.toPrecision(4)).toString();
}

function ChartFrame(props: {
  title: string;
  desc: string;
  alt: string;
  table: ChartTable;
  children: ReactNode;
}) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const [showTable, setShowTable] = useState(true);
  const [alt, setAlt] = useState(props.alt);
  return (
    <figure className="chart-card">
      <svg className="chart" viewBox="0 0 640 360" role="img" aria-labelledby={`${titleId} ${descId}`}>
        <title id={titleId}>{props.title}</title>
        <desc id={descId}>{props.desc}</desc>
        {props.children}
      </svg>
      <div className="alt-box">
        <label htmlFor={`${uid}-alt`}>Suggested alt text</label>
        <textarea id={`${uid}-alt`} value={alt} onChange={(e) => setAlt(e.target.value)} rows={3} />
      </div>
      <div className="btnrow">
        <button type="button" className="secondary" aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? "Hide data table" : "View data table"}
        </button>
      </div>
      {showTable && (
        <div className="tablewrap" tabIndex={0} role="region" aria-label={props.table.caption}>
          <table>
            <caption>{props.table.caption}</caption>
            <thead>
              <tr>
                {props.table.columns.map((c) => (
                  <th key={c} scope="col">{c}</th>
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
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  xMap: (v: number) => number;
  yMap: (v: number) => number;
}) {
  return (
    <g>
      {props.yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={88} x2={612} y1={props.yMap(t)} y2={props.yMap(t)} stroke={GRID} />
          <text x={82} y={props.yMap(t) + 4} textAnchor="end" fontSize={12} fill={SLATE}>{fmt(t)}</text>
        </g>
      ))}
      {props.xTicks.map((t) => (
        <text key={`x${t}`} x={props.xMap(t)} y={318} textAnchor="middle" fontSize={12} fill={SLATE}>{fmt(t)}</text>
      ))}
      <line x1={88} x2={88} y1={28} y2={300} stroke={SLATE} strokeWidth={1.6} />
      <line x1={88} x2={612} y1={300} y2={300} stroke={SLATE} strokeWidth={1.6} />
      <text x={342} y={346} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY}>{props.xLabel}</text>
      <text x={18} y={164} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY} transform="rotate(-90 18 164)">{props.yLabel}</text>
    </g>
  );
}

export function HistogramChart(props: { column: string; bins: HistogramBin[]; n: number }) {
  const maxCount = Math.max(1, ...props.bins.map((b) => b.count));
  const xMin = props.bins[0]?.start ?? 0;
  const xMax = props.bins[props.bins.length - 1]?.end ?? 1;
  const yTicks = niceTicks(0, maxCount, 5);
  const yMax = Math.max(maxCount, yTicks[yTicks.length - 1] ?? maxCount);
  const xMap = (v: number) => 88 + ((v - xMin) / (xMax - xMin || 1)) * 524;
  const yMap = (v: number) => 300 - (v / (yMax || 1)) * 260;
  const title = `Histogram of ${props.column}`;
  const desc = `Histogram of ${props.n} values of ${props.column} in ${props.bins.length} bins. Bar height is frequency. The tallest bin is ${Math.max(...props.bins.map((b) => b.count))}.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Histogram bins for ${props.column}`,
        columns: ["Bin", "Frequency", "Relative frequency"],
        rows: props.bins.map((b) => [b.label, b.count, b.relative.toFixed(4)]),
      }}
    >
      <Axes xTicks={niceTicks(xMin, xMax, 6)} yTicks={yTicks.filter((t) => t >= 0)} xMin={xMin} xMax={xMax} yMin={0} yMax={yMax} xLabel={props.column} yLabel="Frequency" xMap={xMap} yMap={yMap} />
      {props.bins.map((b, i) => {
        const x = xMap(b.start);
        const w = Math.max(1, xMap(b.end) - x - 1);
        const y = yMap(b.count);
        const h = 300 - y;
        return (
          <g key={b.label}>
            <rect x={x} y={y} width={w} height={h} fill={NAVY} stroke={SLATE} />
            {i % 2 === 1 && (
              <rect x={x} y={y} width={w} height={h} fill="url(#hatch)" opacity={0.35} />
            )}
          </g>
        );
      })}
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 L6 0" stroke="#fff" strokeWidth="1.5" />
        </pattern>
      </defs>
    </ChartFrame>
  );
}

export function BoxplotChart(props: { column: string; stats: BoxplotStats }) {
  const s = props.stats;
  const vals = [s.whiskerLow, s.whiskerHigh, ...s.outliers, s.min, s.max];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pad = (max - min) * 0.08 || 1;
  const xMin = min - pad;
  const xMax = max + pad;
  const xMap = (v: number) => 88 + ((v - xMin) / (xMax - xMin || 1)) * 524;
  const y = 160;
  const title = `Boxplot of ${props.column}`;
  const desc = `Boxplot of ${props.column}: n = ${s.n}, minimum ${fmt(s.min)}, Q1 ${fmt(s.q1)}, median ${fmt(s.median)}, Q3 ${fmt(s.q3)}, maximum ${fmt(s.max)}. Whiskers run from ${fmt(s.whiskerLow)} to ${fmt(s.whiskerHigh)}. ${s.outliers.length} outlier${s.outliers.length === 1 ? "" : "s"} marked with open circles.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Five-number summary and fences for ${props.column}`,
        columns: ["Statistic", "Value"],
        rows: [
          ["n", s.n],
          ["Min", s.min],
          ["Q1", s.q1],
          ["Median", s.median],
          ["Q3", s.q3],
          ["Max", s.max],
          ["IQR", s.iqr],
          ["Lower whisker", s.whiskerLow],
          ["Upper whisker", s.whiskerHigh],
          ["Outliers", s.outliers.length ? s.outliers.join(", ") : "None"],
        ],
      }}
    >
      <line x1={88} x2={612} y1={300} y2={300} stroke={SLATE} strokeWidth={1.6} />
      {niceTicks(xMin, xMax, 6).map((t) => (
        <text key={t} x={xMap(t)} y={318} textAnchor="middle" fontSize={12} fill={SLATE}>{fmt(t)}</text>
      ))}
      <text x={342} y={346} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY}>{props.column}</text>
      <line x1={xMap(s.whiskerLow)} x2={xMap(s.q1)} y1={y} y2={y} stroke={SLATE} strokeWidth={2} />
      <line x1={xMap(s.q3)} x2={xMap(s.whiskerHigh)} y1={y} y2={y} stroke={SLATE} strokeWidth={2} />
      <line x1={xMap(s.whiskerLow)} x2={xMap(s.whiskerLow)} y1={y - 16} y2={y + 16} stroke={SLATE} strokeWidth={2} />
      <line x1={xMap(s.whiskerHigh)} x2={xMap(s.whiskerHigh)} y1={y - 16} y2={y + 16} stroke={SLATE} strokeWidth={2} />
      <rect x={xMap(s.q1)} y={y - 36} width={Math.max(1, xMap(s.q3) - xMap(s.q1))} height={72} fill="#E8F6F3" stroke={TEAL} strokeWidth={2} />
      <line x1={xMap(s.median)} x2={xMap(s.median)} y1={y - 36} y2={y + 36} stroke={NAVY} strokeWidth={3} />
      {s.outliers.map((v, i) => (
        <circle key={`${v}-${i}`} cx={xMap(v)} cy={y} r={5} fill="#fff" stroke={AMBER} strokeWidth={2} />
      ))}
      <text x={80} y={48} fontSize={12} fill={SLATE}>Box = Q1 to Q3 · line = median · open circles = outliers</text>
    </ChartFrame>
  );
}

export function DotplotChart(props: { column: string; values: number[] }) {
  const values = props.values;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const xMap = (v: number) => 88 + ((v - min) / (max - min || 1)) * 524;
  // Stack identical values.
  const stacks = new Map<number, number>();
  const dots = values.map((v) => {
    const k = stacks.get(v) ?? 0;
    stacks.set(v, k + 1);
    return { v, k };
  });
  const maxStack = Math.max(1, ...stacks.values());
  const title = `Dotplot of ${props.column}`;
  const desc = `Dotplot of ${values.length} values of ${props.column}, ranging from ${fmt(min)} to ${fmt(max)}. Each dot is one observation; stacked dots share the same value.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Dotplot values for ${props.column}`,
        columns: ["Value", "Count"],
        rows: [...stacks.entries()].sort((a, b) => a[0] - b[0]).map(([v, c]) => [v, c]),
      }}
    >
      <line x1={88} x2={612} y1={300} y2={300} stroke={SLATE} strokeWidth={1.6} />
      {niceTicks(min, max, 6).map((t) => (
        <text key={t} x={xMap(t)} y={318} textAnchor="middle" fontSize={12} fill={SLATE}>{fmt(t)}</text>
      ))}
      <text x={342} y={346} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY}>{props.column}</text>
      {dots.map((d, i) => (
        <circle key={i} cx={xMap(d.v)} cy={292 - d.k * Math.min(14, 240 / maxStack)} r={4.5} fill={NAVY} stroke="#fff" />
      ))}
    </ChartFrame>
  );
}

const BAR_COLORS = [NAVY, TEAL, AMBER, "#B71C1C", "#52616B"];

export function BarChart(props: { column: string; labels: string[]; counts: number[] }) {
  const max = Math.max(1, ...props.counts);
  const yMap = (v: number) => 300 - (v / max) * 250;
  const slot = 524 / Math.max(1, props.labels.length);
  const title = `Bar chart of ${props.column}`;
  const desc = `Bar chart of ${props.column} with ${props.labels.length} categories. Bar height is the count. Patterns distinguish categories in addition to color.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Counts for ${props.column}`,
        columns: ["Category", "Count"],
        rows: props.labels.map((l, i) => [l, props.counts[i]]),
      }}
    >
      <line x1={88} x2={88} y1={28} y2={300} stroke={SLATE} strokeWidth={1.6} />
      <line x1={88} x2={612} y1={300} y2={300} stroke={SLATE} strokeWidth={1.6} />
      {niceTicks(0, max, 5).filter((t) => t >= 0).map((t) => (
        <g key={t}>
          <line x1={88} x2={612} y1={yMap(t)} y2={yMap(t)} stroke={GRID} />
          <text x={66} y={yMap(t) + 4} textAnchor="end" fontSize={12} fill={SLATE}>{fmt(t)}</text>
        </g>
      ))}
      {props.labels.map((lab, i) => {
        const x = 88 + i * slot + slot * 0.15;
        const w = slot * 0.7;
        const y = yMap(props.counts[i]);
        return (
          <g key={lab}>
            <rect x={x} y={y} width={w} height={300 - y} fill={BAR_COLORS[i % BAR_COLORS.length]} stroke={SLATE} />
            {i % 2 === 1 && <rect x={x} y={y} width={w} height={300 - y} fill="url(#barhatch)" opacity={0.4} />}
            <text x={x + w / 2} y={318} textAnchor="middle" fontSize={11} fill={SLATE}>{lab.length > 10 ? `${lab.slice(0, 9)}…` : lab}</text>
          </g>
        );
      })}
      <defs>
        <pattern id="barhatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 L6 0" stroke="#fff" strokeWidth="1.4" />
        </pattern>
      </defs>
      <text x={342} y={346} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY}>{props.column}</text>
      <text x={18} y={164} textAnchor="middle" fontSize={13} fontWeight={700} fill={NAVY} transform="rotate(-90 18 164)">Count</text>
    </ChartFrame>
  );
}

export function PieChart(props: { column: string; labels: string[]; counts: number[] }) {
  const total = props.counts.reduce((s, v) => s + v, 0) || 1;
  const cx = 250;
  const cy = 180;
  const r = 120;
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
    const mid = (start + end) / 2;
    return { lab, i, frac, path: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`, lx: cx + (r + 18) * Math.cos(mid), ly: cy + (r + 18) * Math.sin(mid) };
  });
  const title = `Pie chart of ${props.column}`;
  const desc = `Pie chart of ${props.column}. Slice size is the share of ${total} observations. Each slice is labeled with its category and percent.`;
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Pie chart shares for ${props.column}`,
        columns: ["Category", "Count", "Percent"],
        rows: props.labels.map((l, i) => [l, props.counts[i], `${((props.counts[i] / total) * 100).toFixed(1)}%`]),
      }}
    >
      {slices.map((s) => (
        <g key={s.lab}>
          <path d={s.path} fill={BAR_COLORS[s.i % BAR_COLORS.length]} stroke="#fff" strokeWidth={2} />
          <text x={s.lx} y={s.ly} textAnchor="middle" fontSize={11} fill={SLATE}>{`${s.lab} ${(s.frac * 100).toFixed(1)}%`}</text>
        </g>
      ))}
      <g transform="translate(430 70)">
        {props.labels.map((lab, i) => (
          <g key={lab} transform={`translate(0 ${i * 22})`}>
            <rect width={14} height={14} fill={BAR_COLORS[i % BAR_COLORS.length]} stroke={SLATE} />
            {i % 2 === 1 && <rect width={14} height={14} fill="url(#piehatch)" />}
            <text x={20} y={12} fontSize={12} fill={SLATE}>{lab}</text>
          </g>
        ))}
      </g>
      <defs>
        <pattern id="piehatch" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4 L4 0" stroke="#fff" strokeWidth="1.2" />
        </pattern>
      </defs>
    </ChartFrame>
  );
}

export function ScatterChart(props: {
  xName: string;
  yName: string;
  x: number[];
  y: number[];
  fit?: LinearFit | null;
}) {
  const xMin0 = Math.min(...props.x);
  const xMax0 = Math.max(...props.x);
  const yMin0 = Math.min(...props.y);
  const yMax0 = Math.max(...props.y);
  const xPad = (xMax0 - xMin0) * 0.08 || 1;
  const yPad = (yMax0 - yMin0) * 0.08 || 1;
  const xMin = xMin0 - xPad;
  const xMax = xMax0 + xPad;
  const yMin = yMin0 - yPad;
  const yMax = yMax0 + yPad;
  const xMap = (v: number) => 88 + ((v - xMin) / (xMax - xMin || 1)) * 524;
  const yMap = (v: number) => 300 - ((v - yMin) / (yMax - yMin || 1)) * 260;
  const fit = props.fit;
  const title = fit
    ? `Scatterplot of ${props.yName} versus ${props.xName} with fitted line`
    : `Scatterplot of ${props.yName} versus ${props.xName}`;
  const desc = fit
    ? `Scatterplot of ${props.x.length} points. Fitted line y-hat = ${fmt(fit.intercept)} + ${fmt(fit.slope)} x, r = ${fmt(fit.r)}.`
    : `Scatterplot of ${props.x.length} points of ${props.yName} versus ${props.xName}.`;
  const line = useMemo(() => {
    if (!fit || !Number.isFinite(fit.slope)) return null;
    return {
      x1: xMap(xMin),
      y1: yMap(fit.intercept + fit.slope * xMin),
      x2: xMap(xMax),
      y2: yMap(fit.intercept + fit.slope * xMax),
    };
  }, [fit, xMin, xMax, yMin, yMax]);
  return (
    <ChartFrame
      title={title}
      desc={desc}
      alt={desc}
      table={{
        caption: `Paired values for ${props.yName} versus ${props.xName}`,
        columns: [props.xName, props.yName],
        rows: props.x.slice(0, 200).map((xv, i) => [xv, props.y[i]]),
      }}
    >
      <Axes
        xTicks={niceTicks(xMin, xMax, 6)}
        yTicks={niceTicks(yMin, yMax, 5)}
        xMin={xMin}
        xMax={xMax}
        yMin={yMin}
        yMax={yMax}
        xLabel={props.xName}
        yLabel={props.yName}
        xMap={xMap}
        yMap={yMap}
      />
      {props.x.map((xv, i) => (
        <circle key={i} cx={xMap(xv)} cy={yMap(props.y[i])} r={4} fill={NAVY} stroke="#fff" />
      ))}
      {line && <line x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={TEAL} strokeWidth={2.5} />}
      {fit && Number.isFinite(fit.slope) && (
        <g>
          <rect x={88} y={36} width={280} height={26} rx={6} fill="#E8F6F3" stroke={TEAL} />
          <text x={228} y={54} textAnchor="middle" fontSize={12} fontWeight={700} fill={TEAL}>
            {`ŷ = ${fmt(fit.intercept)} + ${fmt(fit.slope)}x   (r = ${fmt(fit.r)})`}
          </text>
        </g>
      )}
    </ChartFrame>
  );
}
