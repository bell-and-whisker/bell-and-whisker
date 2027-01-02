import { useState } from "react";
import { meanMargin, meanSampleSize, proportionMargin, proportionSampleSize } from "../stats/sample-size";
import { ModalDialog } from "./ModalDialog";
import { Phrase } from "../i18n/Phrase";
import { t } from "../i18n/runtime";
import { formatFixed } from "../format/number";

export function SampleSizeDialog(props: {
  returnFocus: HTMLElement | null;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}) {
  const [kind, setKind] = useState<"mean" | "proportion">("mean");
  const [goal, setGoal] = useState<"margin" | "sample">("sample");
  const [spread, setSpread] = useState("15");
  const [p, setP] = useState("0.5");
  const [n, setN] = useState("100");
  const [margin, setMargin] = useState("3");
  const [level, setLevel] = useState("0.95");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  function compute() {
    try {
      const confidence = Number(level);
      const next = kind === "mean"
        ? goal === "margin"
          ? meanMargin(Number(spread), Number(n), confidence)
          : meanSampleSize(Number(spread), Number(margin), confidence)
        : goal === "margin"
          ? proportionMargin(Number(p), Number(n), confidence)
          : proportionSampleSize(Number(p), Number(margin), confidence);
      const text = goal === "margin"
        ? `Margin of error = ${formatFixed(next.margin ?? NaN, 4)}. Critical value = ${formatFixed(next.critical ?? NaN, 3)}.`
        : `Required sample size = ${next.sampleSize}. The result is rounded up. Critical value = ${formatFixed(next.critical ?? NaN, 3)}.`;
      setError(null);
      setResult(text);
      props.onAnnounce(text);
    } catch (err) {
      const message = err instanceof Error ? err.message : "The calculator could not use those values.";
      setResult(null);
      setError(message);
      props.onAnnounce(message);
    }
  }

  return (
    <ModalDialog labelledBy="sample-size-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="sample-size-h">{t("Sample Size and Margin of Error")}</h2>
      <p className="note"><Phrase text="Plan a confidence interval for one mean or one proportion. A sample standard deviation is used the same way as a known population standard deviation. Sample size is rounded up." /></p>
      <div className="field">
        <label htmlFor="plan-kind">{t("Estimate")}</label>
        <select id="plan-kind" value={kind} onChange={(event) => setKind(event.target.value === "proportion" ? "proportion" : "mean")}>
          <option value="mean">{t("One mean")}</option>
          <option value="proportion">{t("One proportion")}</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="plan-goal">{t("Find")}</label>
        <select id="plan-goal" value={goal} onChange={(event) => setGoal(event.target.value === "margin" ? "margin" : "sample")}>
          <option value="sample">{t("Required sample size")}</option>
          <option value="margin">{t("Margin of error")}</option>
        </select>
      </div>
      {kind === "mean" ? (
        <div className="field">
          <label htmlFor="plan-sd">{t("Standard deviation, sigma or s")}</label>
          <input id="plan-sd" value={spread} onChange={(event) => setSpread(event.target.value)} />
        </div>
      ) : (
        <div className="field">
          <label htmlFor="plan-p">{t("Proportion, or 0.5 if unknown")}</label>
          <input id="plan-p" value={p} onChange={(event) => setP(event.target.value)} />
        </div>
      )}
      {goal === "margin" ? (
        <div className="field">
          <label htmlFor="plan-n">{t("Sample size")}</label>
          <input id="plan-n" value={n} onChange={(event) => setN(event.target.value)} />
        </div>
      ) : (
        <div className="field">
          <label htmlFor="plan-e">{t("Margin of error")}</label>
          <input id="plan-e" value={margin} onChange={(event) => setMargin(event.target.value)} />
        </div>
      )}
      <div className="field">
        <label htmlFor="plan-level">{t("Confidence level")}</label>
        <input id="plan-level" value={level} onChange={(event) => setLevel(event.target.value)} />
      </div>
      {error && <p className="alert" role="alert"><Phrase text={error} /></p>}
      {result && <p className="note" role="status"><Phrase text={result} /></p>}
      <div className="btnrow">
        <button type="button" onClick={compute}>{t("Compute")}</button>
        <button type="button" className="secondary" onClick={props.onClose}>{t("Close")}</button>
      </div>
    </ModalDialog>
  );
}
