import { ChartFrame, ticksInside } from "./Charts";
import { PLOT, PLOT_H, PLOT_W } from "./clip";
import { formatTick } from "./format";
import { curveDescription, inShadedTail, sampleCurve, type PValueCurveSpec } from "../stats/pvalue-curve";
import { formatPValue } from "../stats/format";

const NAVY = "#1F4E79";
const TEAL = "#00695C";
const AMBER = "#9A5B00";
const SLATE = "#263238";

function scale(value: number, min: number, max: number, start: number, end: number): number {
  if (max === min) return (start + end) / 2;
  return start + ((value - min) / (max - min)) * (end - start);
}

export function PValueCurve({ spec, digits }: { spec: PValueCurveSpec; digits: number }) {
  const { xs, ys } = sampleCurve(spec);
  const xmin = xs[0] ?? 0;
  const xmax = xs[xs.length - 1] ?? 1;
  const ymax = Math.max(...ys, 1e-9);
  const xMap = (x: number) => scale(x, xmin, xmax, PLOT.left, PLOT.right);
  const yMap = (y: number) => scale(y, 0, ymax * 1.08, PLOT.bottom, PLOT.top);
  const desc = curveDescription(spec, digits);
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${xMap(x).toFixed(2)},${yMap(ys[i] ?? 0).toFixed(2)}`).join(" ");
  const shades: string[] = [];
  let run: number[] = [];
  const flush = () => {
    if (run.length < 2) {
      run = [];
      return;
    }
    const first = run[0]!;
    const last = run[run.length - 1]!;
    const top = run.map((i) => `${xMap(xs[i]!).toFixed(2)},${yMap(ys[i] ?? 0).toFixed(2)}`).join(" L");
    shades.push(`M${xMap(xs[first]!).toFixed(2)},${PLOT.bottom} L${top} L${xMap(xs[last]!).toFixed(2)},${PLOT.bottom} Z`);
    run = [];
  };
  xs.forEach((x, i) => {
    if (inShadedTail(spec, x)) run.push(i);
    else flush();
  });
  flush();
  const statX = Math.min(xmax, Math.max(xmin, spec.statistic));
  const pLabel = `P = ${formatPValue(spec.pValue, digits)}`;

  return (
    <ChartFrame
      title="P-value curve"
      desc={desc}
      alt={desc}
      tableOpen={false}
      table={{
        caption: "P-value curve plotted values",
        columns: ["x", "density", "shaded"],
        rows: xs.filter((_, i) => i % 6 === 0).map((x, index) => {
          const i = index * 6;
          return [Number(x.toFixed(3)), Number((ys[i] ?? 0).toFixed(4)), inShadedTail(spec, x) ? "yes" : "no"];
        }),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill="#fff" />
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={SLATE} strokeWidth={2} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={SLATE} strokeWidth={2} />
      {shades.map((d) => (
        <path key={d} data-plot-mark="shade" d={d} fill={TEAL} fillOpacity={0.35} stroke="none" />
      ))}
      <path d={line} fill="none" stroke={NAVY} strokeWidth={2.5} />
      <line data-plot-mark="statistic" x1={xMap(statX)} x2={xMap(statX)} y1={PLOT.top} y2={PLOT.bottom} stroke={AMBER} strokeWidth={2.5} />
      {ticksInside(xmin, xmax).map((tick, i, all) => (
        <text key={tick} data-tick="x" x={xMap(tick)} y={PLOT.bottom + 20} textAnchor={i === 0 ? "start" : i === all.length - 1 ? "end" : "middle"} fontSize={16} fill={SLATE}>{formatTick(tick)}</text>
      ))}
      <text x={PLOT.right} y={PLOT.top + 16} textAnchor="end" fontSize={16} fontWeight={700} fill={NAVY}>{pLabel}</text>
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={NAVY}>
        {spec.family === "z" ? "z" : spec.family === "t" ? "t" : spec.family === "chisq" ? "Chi-square" : "F"}
      </text>
    </ChartFrame>
  );
}
