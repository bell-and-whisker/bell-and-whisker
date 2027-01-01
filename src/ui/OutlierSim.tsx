import { useEffect, useMemo, useState } from "react";
import { DotplotChart, ScatterChart } from "../charts/Charts";
import { regressionEquation } from "../charts/format";
import { dotplotPreset, dotplotStats, OUTLIER_PRESETS, scatterFit, scatterPreset } from "../stats/outlier-sim";
import { t } from "../i18n/runtime";

export function OutlierSim() {
  const [kind, setKind] = useState<"dotplot" | "scatter">("dotplot");
  const [presetId, setPresetId] = useState(OUTLIER_PRESETS[0]!.id);
  const preset = OUTLIER_PRESETS.find((item) => item.id === presetId) ?? OUTLIER_PRESETS[0]!;
  const dot = useMemo(() => dotplotPreset(preset), [preset]);
  const scatter = useMemo(() => scatterPreset(preset), [preset]);
  const [point, setPoint] = useState(dot.start);
  const [moveX, setMoveX] = useState(false);
  const [px, setPx] = useState(scatter.startX);
  const [py, setPy] = useState(scatter.startY);
  const [spoken, setSpoken] = useState("");

  useEffect(() => {
    setPoint(dot.start);
    setPx(scatter.startX);
    setPy(scatter.startY);
  }, [dot.start, scatter.startX, scatter.startY]);

  const values = [...dot.fixed, point];
  const stats = dotplotStats(values);
  const xs = [...scatter.x, px];
  const ys = [...scatter.y, py];
  const fit = scatterFit(xs, ys);
  const readout = kind === "dotplot"
    ? `Outlier ${point.toFixed(1)}. Mean ${stats.mean.toFixed(2)}. Median ${stats.median.toFixed(2)}.`
    : `Point (${px.toFixed(1)}, ${py.toFixed(1)}). ${regressionEquation(fit.intercept, fit.slope, fit.r)}. R-squared ${fit.rSquared.toFixed(3)}.`;

  useEffect(() => {
    const handle = window.setTimeout(() => setSpoken(readout), 400);
    return () => window.clearTimeout(handle);
  }, [readout]);

  return (
    <div>
      <fieldset className="survey-q">
        <legend>{t("Graph")}</legend>
        <label className="check"><input type="radio" name="outlier-kind" checked={kind === "dotplot"} onChange={() => setKind("dotplot")} /> {t("Dotplot")}</label>
        <label className="check"><input type="radio" name="outlier-kind" checked={kind === "scatter"} onChange={() => setKind("scatter")} /> {t("Scatterplot")}</label>
      </fieldset>
      <div className="field">
        <label htmlFor="outlier-preset">{t("Preset")}</label>
        <select id="outlier-preset" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
          {OUTLIER_PRESETS.map((item) => <option key={item.id} value={item.id}>{t(`${item.label}, seed ${item.seed}`)}</option>)}
        </select>
      </div>
      {kind === "dotplot" ? (
        <>
          <div className="field">
            <label htmlFor="outlier-point">{t("Outlier value")}</label>
            <input id="outlier-point" type="range" min={dot.min} max={dot.max} step={0.5} value={point} onChange={(e) => setPoint(Number(e.target.value))} />
            <input aria-label={t("Outlier value, typed")} inputMode="decimal" value={String(point)} onChange={(e) => {
              const next = Number(e.target.value);
              if (Number.isFinite(next)) setPoint(next);
            }} />
          </div>
          <DotplotChart column="Value" values={values} stats={stats} markMean markMedian />
          <p>{t(`Mean ${stats.mean.toFixed(2)}. Median ${stats.median.toFixed(2)}. The mean follows the outlier. The median barely moves.`)}</p>
        </>
      ) : (
        <>
          <div className="field">
            <label htmlFor="outlier-y">{t("Move the point vertically")}</label>
            <input id="outlier-y" type="range" min={scatter.yMin} max={scatter.yMax} step={0.5} value={py} onChange={(e) => setPy(Number(e.target.value))} />
            <input aria-label={t("Point y value, typed")} inputMode="decimal" value={String(py)} onChange={(e) => {
              const next = Number(e.target.value);
              if (Number.isFinite(next)) setPy(next);
            }} />
          </div>
          <label className="check"><input type="checkbox" checked={moveX} onChange={(e) => setMoveX(e.target.checked)} /> {t("Also move the point horizontally")}</label>
          {moveX && (
            <div className="field">
              <label htmlFor="outlier-x">{t("Move the point horizontally")}</label>
              <input id="outlier-x" type="range" min={scatter.xMin} max={scatter.xMax} step={0.5} value={px} onChange={(e) => setPx(Number(e.target.value))} />
              <input aria-label={t("Point x value, typed")} inputMode="decimal" value={String(px)} onChange={(e) => {
                const next = Number(e.target.value);
                if (Number.isFinite(next)) setPx(next);
              }} />
            </div>
          )}
          <ScatterChart xName="x" yName="y" x={xs} y={ys} fit={fit} />
          <p>{regressionEquation(fit.intercept, fit.slope, fit.r)}. R² = {fit.rSquared.toFixed(3)}.</p>
        </>
      )}
      <p className="live" role="status" aria-live="polite">{t(spoken)}</p>
    </div>
  );
}
