import { boxplotStats, locatorPercentile, sortedCopy } from "../stats/descriptive";
import type { QQPoint } from "../stats/describe-extra";
import { ChartFrame, ticksInside, type GraphLabels } from "./Charts";
import { formatCoord, formatDisplay, formatPlaces } from "../format/number";

function chosen(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}
import { PLOT, PLOT_H, PLOT_W } from "./clip";
import { formatTick } from "./format";
import { chart, SERIES } from "./paint";


function scale(min: number, max: number, a: number, b: number) {
  const span = max - min || 1;
  return (v: number) => a + ((v - min) / span) * (b - a);
}

export function GroupedBoxplotChart(props: { column: string; groups: Array<{ group: string; values: number[] }>; labels?: GraphLabels }) {
    const stats = props.groups.map((g) => ({ group: g.group, stats: boxplotStats({ values: g.values, n: g.values.length, missing: 0, ignoredText: [] }) }));
  const lows = stats.map((s) => s.stats.min);
  const highs = stats.map((s) => s.stats.max);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const yMap = scale(min, max, PLOT.bottom, PLOT.top);
  const ticks = ticksInside(min, max);
  const slot = PLOT_W / Math.max(1, stats.length);
  return (
    <ChartFrame
      title={chosen(props.labels?.title, `Side-by-side boxplots of ${props.column}`)}
      desc={`Boxplots of ${props.column} for ${stats.length} groups: ${stats.map((item) => item.group).join(", ")}. Whiskers use the 1.5 IQR rule.`}
      alt={`Side-by-side boxplots of ${props.column}. Groups: ${stats.map((item) => item.group).join(", ")}.`}
      table={{
        caption: `Grouped boxplot values for ${props.column}`,
        columns: ["Group", "n", "Min", "Q1", "Median", "Q3", "Max"],
        rows: stats.map((s) => [s.group, s.stats.n, formatTick(s.stats.min), formatTick(s.stats.q1), formatTick(s.stats.median), formatTick(s.stats.q3), formatTick(s.stats.max)]),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PLOT.left} x2={PLOT.right} y1={yMap(t)} y2={yMap(t)} stroke={chart.grid} strokeWidth={1} />
          <text data-tick="y" x={PLOT.left - 8} y={yMap(t) + 4} textAnchor="end" fontSize={13} fill={chart.axis}>{formatTick(t)}</text>
        </g>
      ))}
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      {stats.map((s, i) => {
        const cx = PLOT.left + slot * i + slot / 2;
        const w = Math.min(36, slot * 0.45);
        return (
          <g key={s.group}>
            <line x1={cx} x2={cx} y1={yMap(s.stats.whiskerLow)} y2={yMap(s.stats.whiskerHigh)} stroke={chart.series1} strokeWidth={2.25} />
            <rect data-plot-mark="box" data-tip={`${s.group}: minimum ${formatTick(s.stats.min)}, Q1 ${formatTick(s.stats.q1)}, median ${formatTick(s.stats.median)}, Q3 ${formatTick(s.stats.q3)}, maximum ${formatTick(s.stats.max)}. Outliers: ${s.stats.outliers.length ? s.stats.outliers.map((o) => formatTick(o)).join(", ") : "none"}.`} x={cx - w / 2} y={yMap(s.stats.q3)} width={w} height={Math.max(1, yMap(s.stats.q1) - yMap(s.stats.q3))} fill={SERIES[i % SERIES.length]} stroke={chart.axis} strokeWidth={2.25} />
            <line x1={cx - w / 2} x2={cx + w / 2} y1={yMap(s.stats.median)} y2={yMap(s.stats.median)} stroke={chart.bg} strokeWidth={2.25} />
            {s.stats.outliers.map((o, k) => (
              <circle key={k} data-plot-mark="point" data-tip={`${s.group} outlier ${formatTick(o)}.`} cx={cx} cy={yMap(o)} r={3.5} fill={chart.bg} stroke={chart.series3} strokeWidth={2.25} />
            ))}
            <text x={cx} y={PLOT.bottom + 18} textAnchor="middle" fontSize={13} fill={chart.axis}>{s.group}</text>
          </g>
        );
      })}
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>{chosen(props.labels?.x, props.column)}</text>
    </ChartFrame>
  );
}

export function GroupedBarChart(props: {
  rowName: string;
  colName: string;
  rowLabels: string[];
  colLabels: string[];
  counts: number[][];
  stacked: boolean;
  labels?: GraphLabels;
}) {
  const totals = props.stacked
    ? props.rowLabels.map((_, i) => props.counts[i].reduce((s, v) => s + v, 0))
    : props.counts.flat();
  const max = Math.max(1, ...totals);
  const yMap = scale(0, max, PLOT.bottom, PLOT.top);
  const ticks = ticksInside(0, max);
  const slot = PLOT_W / Math.max(1, props.rowLabels.length);
  return (
    <ChartFrame
      title={chosen(props.labels?.title, `${props.stacked ? "Stacked" : "Grouped"} bar chart of ${props.rowName} by ${props.colName}`)}
      desc={`${props.stacked ? "Stacked" : "Side-by-side"} bars. Each group is labeled on the horizontal axis.`}
      alt={`${props.stacked ? "Stacked" : "Grouped"} bar chart of ${props.rowName} and ${props.colName}.`}
      table={{
        caption: `Counts of ${props.rowName} by ${props.colName}`,
        columns: [props.rowName, ...props.colLabels],
        rows: props.rowLabels.map((r, i) => [r, ...props.counts[i]]),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PLOT.left} x2={PLOT.right} y1={yMap(t)} y2={yMap(t)} stroke={chart.grid} strokeWidth={1} />
          <text data-tick="y" x={PLOT.left - 8} y={yMap(t) + 4} textAnchor="end" fontSize={13} fill={chart.axis}>{formatTick(t)}</text>
        </g>
      ))}
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      {props.rowLabels.map((lab, i) => {
        const x0 = PLOT.left + slot * i + 8;
        if (props.stacked) {
          let acc = 0;
          return (
            <g key={lab}>
              {props.colLabels.map((c, j) => {
                const v = props.counts[i][j];
                const y = yMap(acc + v);
                const h = yMap(acc) - y;
                acc += v;
                return <rect key={c} data-plot-mark="bar" data-tip={`${lab}, ${c}: count ${v}.`} x={x0} y={y} width={Math.max(8, slot - 16)} height={Math.max(0, h)} fill={SERIES[j % SERIES.length]} stroke={chart.axis} strokeWidth={2.25} />;
              })}
              <text x={x0 + (slot - 16) / 2} y={PLOT.bottom + 18} textAnchor="middle" fontSize={13} fill={chart.axis}>{lab}</text>
            </g>
          );
        }
        const bw = Math.max(6, (slot - 16) / Math.max(1, props.colLabels.length));
        return (
          <g key={lab}>
            {props.colLabels.map((c, j) => {
              const v = props.counts[i][j];
              return <rect key={c} data-plot-mark="bar" data-tip={`${lab}, ${c}: count ${v}.`} x={x0 + j * bw} y={yMap(v)} width={bw - 2} height={PLOT.bottom - yMap(v)} fill={SERIES[j % SERIES.length]} stroke={chart.axis} strokeWidth={2.25} />;
            })}
            <text x={PLOT.left + slot * i + slot / 2} y={PLOT.bottom + 18} textAnchor="middle" fontSize={13} fill={chart.axis}>{lab}</text>
          </g>
        );
      })}
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>{chosen(props.labels?.x, props.rowName)}</text>
    </ChartFrame>
  );
}

export function QQChart(props: { column: string; points: QQPoint[]; labels?: GraphLabels }) {
  const xs = props.points.map((p) => p.theoretical);
  const ys = props.points.map((p) => p.sample);
  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const ymin = Math.min(...ys);
  const ymax = Math.max(...ys);
  const xMap = scale(xmin, xmax, PLOT.left, PLOT.right);
  const yMap = scale(ymin, ymax, PLOT.bottom, PLOT.top);
  return (
    <ChartFrame
      title={chosen(props.labels?.title, `Normal probability plot of ${props.column}`)}
      desc={`Each point pairs a sorted ${props.column} value with a standard normal quantile at plotting position (i − 0.5) / n. A straight pattern supports a normal model.`}
      alt={`Normal probability plot of ${props.column}.`}
      table={{
        caption: `Normal probability plot points for ${props.column}`,
        columns: ["Order", "Theoretical quantile", "Sample value"],
        rows: props.points.map((p) => [p.order, Number(formatPlaces(p.theoretical, 4)), p.sample]),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      {ticksInside(ymin, ymax).map((t) => (
        <g key={t}>
          <line x1={PLOT.left} x2={PLOT.right} y1={yMap(t)} y2={yMap(t)} stroke={chart.grid} strokeWidth={1} />
          <text data-tick="y" x={PLOT.left - 8} y={yMap(t) + 4} textAnchor="end" fontSize={13} fill={chart.axis}>{formatTick(t)}</text>
        </g>
      ))}
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      {props.points.length >= 2 && (() => {
        const sorted = sortedCopy(props.points.map((p) => p.sample));
        const q1 = locatorPercentile(sorted, 0.25);
        const q3 = locatorPercentile(sorted, 0.75);
        const z1 = -0.67448975;
        const z3 = 0.67448975;
        return <line data-plot-mark="qq-reference" x1={xMap(z1)} y1={yMap(q1)} x2={xMap(z3)} y2={yMap(q3)} stroke={chart.series3} strokeWidth={2.25} />;
      })()}
      {props.points.map((p) => (
        <circle key={p.order} data-plot-mark="point" data-tip={`Order ${p.order}: sample ${p.sample}, theoretical quantile ${formatPlaces(p.theoretical, 3)}.`} cx={xMap(p.theoretical)} cy={yMap(p.sample)} r={3.5} fill={chart.series2} stroke={chart.series1} />
      ))}
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>{chosen(props.labels?.x, "Theoretical normal quantile")}</text>
    </ChartFrame>
  );
}

export function TimeSeriesChart(props: { column: string; values: number[]; xLabel: string; xs: number[]; labels?: GraphLabels }) {
  const ymin = Math.min(...props.values);
  const ymax = Math.max(...props.values);
  const xmin = Math.min(...props.xs);
  const xmax = Math.max(...props.xs);
  const xMap = scale(xmin, xmax, PLOT.left, PLOT.right);
  const yMap = scale(ymin, ymax, PLOT.bottom, PLOT.top);
  const path = props.values.map((v, i) => `${i === 0 ? "M" : "L"}${formatCoord(xMap(props.xs[i]))},${formatCoord(yMap(v))}`).join(" ");
  return (
    <ChartFrame
      title={chosen(props.labels?.title, `Time plot of ${props.column}`)}
      desc={`Line plot of ${props.column} against ${props.xLabel}.`}
      alt={`Time plot of ${props.column} against ${props.xLabel}.`}
      table={{
        caption: `Time plot values for ${props.column}`,
        columns: [props.xLabel, props.column],
        rows: props.values.map((v, i) => [formatTick(props.xs[i] ?? i), formatTick(v)]),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      {ticksInside(ymin, ymax).map((t) => (
        <g key={`y${t}`}>
          <line x1={PLOT.left} x2={PLOT.right} y1={yMap(t)} y2={yMap(t)} stroke={chart.grid} strokeWidth={1} />
          <text data-tick="y" x={PLOT.left - 8} y={yMap(t) + 4} textAnchor="end" fontSize={13} fill={chart.axis}>{formatTick(t)}</text>
        </g>
      ))}
      {ticksInside(xmin, xmax).map((t, i, arr) => (
        <text key={`x${t}`} data-tick="x" x={xMap(t)} y={PLOT.bottom + 18} textAnchor={i === 0 ? "start" : i === arr.length - 1 ? "end" : "middle"} fontSize={13} fill={chart.axis}>{formatTick(t)}</text>
      ))}
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <path d={path} fill="none" stroke={chart.series1} strokeWidth={2.25} />
      {props.values.map((v, i) => (
        <circle key={i} data-plot-mark="point" data-tip={`${props.xLabel} ${props.xs[i]}, ${props.column} ${v}, row ${i + 1}.`} cx={xMap(props.xs[i])} cy={yMap(v)} r={3} fill={chart.series2} stroke={chart.series1} />
      ))}
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>{chosen(props.labels?.x, props.xLabel)}</text>
    </ChartFrame>
  );
}

export function DistributionChart(props: {
  title: string;
  desc: string;
  xs: number[];
  ys: number[];
  shade: (x: number) => boolean;
  boundaries?: Array<{ x: number; label: string }>;
  discrete?: boolean;
  digits?: number;
}) {
  const xmin = Math.min(...props.xs);
  const xmax = Math.max(...props.xs);
  const ymax = Math.max(...props.ys, 1e-9);
  const xMap = scale(xmin, xmax, PLOT.left, PLOT.right);
  const yMap = scale(0, ymax * 1.08, PLOT.bottom, PLOT.top);
  return (
    <ChartFrame
      title={props.title}
      desc={props.desc}
      alt={props.desc}
      tableOpen={false}
      table={{
        caption: `${props.title} plotted values`,
        columns: ["x", "density or probability", "shaded"],
        rows: props.xs.filter((_, i) => i % 4 === 0).map((x) => {
          const i = props.xs.indexOf(x);
          const digits = props.digits ?? 4;
          return [formatDisplay(x, digits), formatDisplay(props.ys[i] ?? NaN, digits), props.shade(x) ? "yes" : "no"];
        }),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      {ticksInside(xmin, xmax).map((t, i, arr) => (
        <text key={t} data-tick="x" x={xMap(t)} y={PLOT.bottom + 20} textAnchor={i === 0 ? "start" : i === arr.length - 1 ? "end" : "middle"} fontSize={16} fill={chart.axis}>{formatTick(t)}</text>
      ))}
      {props.discrete
        ? props.xs.map((x, i) => (
          <rect
            key={x}
            data-plot-mark="bar"
            x={xMap(x) - 6}
            y={yMap(props.ys[i])}
            width={12}
            height={Math.max(0, PLOT.bottom - yMap(props.ys[i]))}
            fill={props.shade(x) ? chart.shadeStroke : chart.grid}
            stroke={chart.axis}
            strokeWidth={2.25}
          />
        ))
        : (
          <>
            <path data-shade="true" d={shadePath(props.xs, props.ys, props.shade, xMap, yMap)} fill={chart.shadeFill} stroke="none" />
            <path
              d={props.xs.map((x, i) => `${i === 0 ? "M" : "L"}${formatCoord(xMap(x))},${formatCoord(yMap(props.ys[i]))}`).join(" ")}
              fill="none"
              stroke={chart.series1}
              strokeWidth={2.25}
            />
            {(props.boundaries ?? []).map((b) => (
              <g key={b.label}>
                <line x1={xMap(b.x)} x2={xMap(b.x)} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.series3} strokeWidth={2.25} />
                <text x={xMap(b.x)} y={PLOT.top - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.series3}>{b.label}</text>
              </g>
            ))}
          </>
        )}
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>Value</text>
    </ChartFrame>
  );
}

function shadePath(
  xs: number[],
  ys: number[],
  shade: (x: number) => boolean,
  xMap: (v: number) => number,
  yMap: (v: number) => number,
): string {
  const parts: string[] = [];
  let open = false;
  for (let i = 0; i < xs.length; i++) {
    if (!shade(xs[i])) {
      open = false;
      continue;
    }
    const x = formatCoord(xMap(xs[i]));
    const y = formatCoord(yMap(ys[i]));
    if (!open) {
      parts.push(`M${x},${PLOT.bottom} L${x},${y}`);
      open = true;
    } else {
      parts.push(`L${x},${y}`);
    }
    const nextShaded = i + 1 < xs.length && shade(xs[i + 1]);
    if (!nextShaded) parts.push(`L${x},${PLOT.bottom} Z`);
  }
  return parts.join(" ");
}
