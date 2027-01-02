import { useId } from "react";
import { ChartFrame, ticksInside } from "./Charts";
import { PLOT, PLOT_H, PLOT_W } from "./clip";
import { formatTick } from "./format";
import { chart } from "./paint";
import { curveDescription, curveXPixel, inShadedTail, sampleCurve, sampleShade, shadeRegions, type PValueCurveSpec } from "../stats/pvalue-curve";
import { formatCoord, formatPValue, formatPlaces } from "../format/number";


function scale(value: number, min: number, max: number, start: number, end: number): number {
  if (max === min) return (start + end) / 2;
  return start + ((value - min) / (max - min)) * (end - start);
}

export function PValueCurve({ spec, digits }: { spec: PValueCurveSpec; digits: number }) {
  const clipId = useId().replace(/:/g, "");
  const { xs, ys } = sampleCurve(spec);
  const xmin = xs[0] ?? 0;
  const xmax = xs[xs.length - 1] ?? 1;
  const ymax = Math.max(...ys, 1e-9);
  const xMap = (x: number) => scale(x, xmin, xmax, PLOT.left, PLOT.right);
  const yMap = (y: number) => scale(y, 0, ymax * 1.08, PLOT.bottom, PLOT.top);
  const desc = curveDescription(spec, digits);
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${formatCoord(xMap(x))},${formatCoord(yMap(ys[i] ?? 0))}`).join(" ");
  const shades = shadeRegions(spec).map((region) => {
    const sampled = sampleShade(spec, region.from, region.to);
    const top = sampled.xs.map((x, i) => `${formatCoord(xMap(x))},${formatCoord(yMap(sampled.ys[i] ?? 0))}`).join(" L");
    const startX = xMap(sampled.xs[0] ?? region.from);
    const endX = xMap(sampled.xs[sampled.xs.length - 1] ?? region.to);
    return {
      d: `M${formatCoord(startX)},${PLOT.bottom} L${top} L${formatCoord(endX)},${PLOT.bottom} Z`,
      boundary: region.boundary,
    };
  });
  const statX = Math.min(xmax, Math.max(xmin, spec.statistic));
  const statPixel = curveXPixel(spec, statX, PLOT.left, PLOT.right);
  const formattedP = formatPValue(spec.pValue, digits);
  const pLabel = formattedP.startsWith("<") || formattedP.startsWith(">") ? `P ${formattedP}` : `P = ${formattedP}`;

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
          return [Number(formatPlaces(x, 3)), Number(formatPlaces(ys[i] ?? 0, 4)), inShadedTail(spec, x) ? "yes" : "no"];
        }),
      }}
    >
      <rect data-plot-area="true" x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} fill={chart.bg} />
      <line x1={PLOT.left} x2={PLOT.left} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke={chart.axis} strokeWidth={2.25} />
      <clipPath id={clipId}>
        <rect x={PLOT.left} y={PLOT.top} width={PLOT_W} height={PLOT_H} />
      </clipPath>
      {shades.map((shade) => (
        <path
          key={shade.d}
          data-plot-mark="shade"
          data-shade-boundary={formatCoord(curveXPixel(spec, shade.boundary, PLOT.left, PLOT.right))}
          d={shade.d}
          fill={chart.shadeFill}
          stroke={chart.shadeStroke}
          strokeWidth={2.25}
          clipPath={`url(#${clipId})`}
        />
      ))}
      <path d={line} fill="none" stroke={chart.series1} strokeWidth={2.5} clipPath={`url(#${clipId})`} />
      <line data-plot-mark="statistic" data-statistic-x={formatCoord(statPixel)} x1={statPixel} x2={statPixel} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.series3} strokeWidth={2.25} />
      {spec.family !== "chisq" && spec.family !== "f" && spec.alternative === "two" && spec.statistic !== 0 && (
        <line data-plot-mark="statistic-mirror" x1={curveXPixel(spec, -Math.abs(spec.statistic), PLOT.left, PLOT.right)} x2={curveXPixel(spec, -Math.abs(spec.statistic), PLOT.left, PLOT.right)} y1={PLOT.top} y2={PLOT.bottom} stroke={chart.series3} strokeWidth={2.25} />
      )}
      {ticksInside(xmin, xmax).map((tick, i, all) => (
        <text key={tick} data-tick="x" x={xMap(tick)} y={PLOT.bottom + 20} textAnchor={i === 0 ? "start" : i === all.length - 1 ? "end" : "middle"} fontSize={16} fill={chart.axis}>{formatTick(tick)}</text>
      ))}
      <rect data-plot-mark="p-label" x={PLOT.right - 118} y={PLOT.top + 2} width={116} height={20} rx={4} fill={chart.bg} stroke={chart.axis} strokeWidth={1} />
      <text x={PLOT.right - 8} y={PLOT.top + 16} textAnchor="end" fontSize={16} fontWeight={700} fill={chart.text}>{pLabel}</text>
      <text x={(PLOT.left + PLOT.right) / 2} y={358} textAnchor="middle" fontSize={14} fontWeight={700} fill={chart.text}>
        {spec.family === "z" ? "z" : spec.family === "t" ? "t" : spec.family === "chisq" ? "Chi-square" : "F"}
      </text>
    </ChartFrame>
  );
}
