import { useEffect, useMemo, useState } from "react";
import { DistributionChart } from "../charts/MoreCharts";
import { dchisq, dfF, dnorm, dt } from "../stats/distributions";
import {
  binomialArea,
  binomialMasses,
  chiSquareArea,
  discreteArea,
  fArea,
  inverseBinomial,
  inverseChiSquare,
  inverseDiscrete,
  inverseF,
  inverseNormal,
  inverseT,
  normalArea,
  discreteMoments,
  parseDiscretePairs,
  tArea,
  type AreaKind,
} from "../stats/probability-calc";
import { formatDisplay, formatFixed } from "../format/number";
import { DisplayDigits } from "./DisplayDigits";
import { t } from "../i18n/runtime";
import { spokenProbability } from "./a11y-text";

export type ProbProc = "normal" | "t" | "chisq" | "f" | "binomial" | "custom";

const TITLES: Record<ProbProc, string> = {
  normal: "Normal Distribution",
  t: "t Distribution",
  chisq: "Chi-Square Distribution",
  f: "F Distribution",
  binomial: "Binomial Distribution",
  custom: "Custom Discrete Distribution",
};

export function ProbabilityPanel({ proc, digits, onDigits }: { proc: ProbProc; digits: number; onDigits: (digits: number) => void }) {
  const [mean, setMean] = useState("0");
  const [sd, setSd] = useState("1");
  const [df, setDf] = useState("10");
  const [df2, setDf2] = useState("20");
  const [n, setN] = useState("10");
  const [p, setP] = useState("0.5");
  const [kind, setKind] = useState<AreaKind>("left");
  const [a, setA] = useState(proc === "binomial" ? "5" : "1");
  const [b, setB] = useState("2");
  const [tail, setTail] = useState<"left" | "right">("left");
  const [prob, setProb] = useState("0.8413");
  const [tab, setTab] = useState<"tail" | "between">("tail");
  const [driver, setDriver] = useState<"x" | "prob">("x");
  const [custom, setCustom] = useState("0, 0.2; 1, 0.5; 2, 0.3");
  const customMoments = useMemo(() => {
    if (proc !== "custom") return null;
    try {
      const pairs = parseDiscretePairs(custom);
      return discreteMoments(pairs.values, pairs.probs);
    } catch {
      return null;
    }
  }, [proc, custom]);
  const [computed, setComputed] = useState<{ text: string; probability: number } | null>(null);
  const [spoken, setSpoken] = useState("Enter the values, then choose Compute.");

  const result = computed ?? { text: "Enter the values, then choose Compute.", probability: NaN };

  function announce(text: string) {
    setSpoken("");
    window.setTimeout(() => setSpoken(text), 0);
  }

  useEffect(() => {
    if (computed) computeNow();
    // Reformat an existing result when the display digits change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits]);

  useEffect(() => {
    const handle = window.setTimeout(() => computeLive(), 250);
    return () => window.clearTimeout(handle);
    // Live calculator follows the field edited last.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proc, mean, sd, df, df2, n, p, kind, a, b, prob, tab, driver, digits, custom]);

  function computeLive(): { text: string; probability: number } {
    try {
      const probBlank = prob.trim() === "";
      const xFilled = a.trim() !== "" && Number.isFinite(Number(a));
      const inverseBetween = tab === "between" && (proc === "normal" || proc === "t") && driver === "prob" && !probBlank;
      if (inverseBetween) {
        const target = Number(prob);
        if (!(target > 0 && target < 1)) throw new Error("The probability must be strictly between 0 and 1.");
        if (proc === "normal") {
          requirePositive(Number(sd), "Standard deviation");
          const bounds = inverseNormal(Number(mean), Number(sd), 1 - target, "two");
          setA(formatFixed(bounds.low ?? bounds.value, digits));
          setB(formatFixed(bounds.high ?? bounds.value, digits));
          const next = { text: `${formatFixed(bounds.low ?? bounds.value, digits)} ≤ X ≤ ${formatFixed(bounds.high ?? bounds.value, digits)}`, probability: target };
          setComputed(next);
          return next;
        }
        requireDf(Number(df), "Degrees of freedom");
        const bounds = inverseT(Number(df), 1 - target, "two");
        setA(formatFixed(bounds.low ?? bounds.value, digits));
        setB(formatFixed(bounds.high ?? bounds.value, digits));
        const next = { text: `${formatFixed(bounds.low ?? -bounds.value, digits)} ≤ t ≤ ${formatFixed(bounds.high ?? bounds.value, digits)}`, probability: target };
        setComputed(next);
        return next;
      }
      if (tab === "between" || driver === "x" || (probBlank && xFilled)) {
        const area = computeArea();
        const next = { text: `${area.description.replace(/\s*=\s*[^=]*$/, "")} = ${formatFixed(area.probability, digits)}`, probability: area.probability };
        setProb(formatFixed(area.probability, digits));
        setComputed(next);
        return next;
      }
      const target = Number(prob);
      if (!(target > 0 && target < 1)) throw new Error("The probability must be strictly between 0 and 1.");
      const nextX = inverseValue(target);
      const next = { text: `x = ${formatFixed(nextX, digits)}`, probability: target };
      setA(formatFixed(nextX, digits));
      setComputed(next);
      return next;
    } catch (err) {
      const next = { text: t(err instanceof Error ? err.message : "Check the inputs."), probability: NaN };
      setComputed(next);
      return next;
    }
  }

  function inverseValue(target: number): number {
    const side = kind === "right" ? "right" : "left";
    if (proc === "normal") {
      requirePositive(Number(sd), "Standard deviation");
      return inverseNormal(Number(mean), Number(sd), target, side).value;
    }
    if (proc === "t") {
      requireDf(Number(df), "Degrees of freedom");
      return inverseT(Number(df), target, side).value;
    }
    if (proc === "chisq") {
      requireDf(Number(df), "Degrees of freedom");
      return inverseChiSquare(Number(df), target, side).value;
    }
    if (proc === "f") {
      requireDf(Number(df), "Numerator df");
      requireDf(Number(df2), "Denominator df");
      return inverseF(Number(df), Number(df2), target, side).value;
    }
    if (proc === "custom") {
      const pairs = parseDiscretePairs(custom);
      return inverseDiscrete(pairs.values, pairs.probs, target, side);
    }
    requireBinomial(Number(n), Number(p));
    if (side === "left") return inverseBinomial(Number(n), Number(p), target).value;
    for (let k = 0; k <= Number(n); k++) {
      if (binomialArea(Number(n), Number(p), "right", k).probability <= target) return k;
    }
    return Number(n);
  }

  function computeNow(moveFocus = false) {
    announce(computeLive().text);
    if (moveFocus) window.setTimeout(() => document.getElementById("results-h")?.focus(), 0);
  }

  function computeArea() {
    const x = Number(a);
    const y = Number(b);
    if (!Number.isFinite(x)) throw new Error("Enter a numeric value for a.");
    if (proc === "normal") {
      requirePositive(Number(sd), "Standard deviation");
      return normalArea(Number(mean), Number(sd), kind, x, y);
    }
    if (proc === "t") {
      requireDf(Number(df), "Degrees of freedom");
      return tArea(Number(df), kind, x, y);
    }
    if (proc === "chisq") {
      requireDf(Number(df), "Degrees of freedom");
      return chiSquareArea(Number(df), kind, x, y);
    }
    if (proc === "f") {
      requireDf(Number(df), "Numerator df");
      requireDf(Number(df2), "Denominator df");
      return fArea(Number(df), Number(df2), kind, x, y);
    }
    if (proc === "binomial") {
      if (n.trim() === "" || p.trim() === "") throw new Error("Enter the number of trials and the success probability.");
      requireBinomial(Number(n), Number(p));
      return binomialArea(Number(n), Number(p), kind, x, y);
    }
    const pairs = parseDiscretePairs(custom);
    return discreteArea(pairs.values, pairs.probs, kind, x, y);
  }

  const chart = useMemo(() => buildChart(), [proc, mean, sd, df, df2, n, p, kind, a, b, custom]);

  function buildChart() {
    const x = Number(a);
    const y = Number(b);
    const shade = (v: number) => {
      if (kind === "left") return v <= x;
      if (kind === "left-strict") return v < x;
      if (kind === "equal") return v === x;
      if (kind === "right") return v >= x;
      if (kind === "right-strict") return v > x;
      const lo = Math.min(x, y);
      const hi = Math.max(x, y);
      return kind === "between" ? v >= lo && v <= hi : v <= lo || v >= hi;
    };
    if (proc === "binomial") {
      const trials = Number(n);
      if (!Number.isInteger(trials) || trials < 0 || trials > 10000) return { xs: [], ys: [], shade, discrete: true };
      const masses = binomialMasses(trials, Number(p));
      return { xs: masses.map((m) => m.k), ys: masses.map((m) => m.p), shade, discrete: true };
    }
    if (proc === "custom") {
      try {
        const pairs = parseDiscretePairs(custom);
        return { xs: pairs.values, ys: pairs.probs, shade, discrete: true };
      } catch {
        return { xs: [], ys: [], shade, discrete: true };
      }
    }
    const lo = proc === "normal" ? Number(mean) - 4 * Number(sd) : 0;
    const hi = proc === "normal" ? Number(mean) + 4 * Number(sd) : proc === "t" ? 5 : proc === "chisq" ? Math.max(10, Number(df) * 3) : 6;
    const xs = Array.from({ length: 80 }, (_, i) => lo + ((hi - lo) * i) / 79);
    const ys = xs.map((v) => {
      if (proc === "normal") return dnorm(v, Number(mean), Number(sd));
      if (proc === "t") return dt(v, Number(df));
      if (proc === "chisq") return dchisq(v, Number(df));
      return dfF(v, Number(df), Number(df2));
    });
    return { xs, ys, shade, discrete: false };
  }

  return (
    <div>
      <div className="param-row">
      <DisplayDigits digits={digits} onDigits={onDigits} />
      {proc === "normal" && (
        <>
          <Field id="p-mean" label="Mean" value={mean} onChange={setMean} />
          <Field id="p-sd" label="Standard deviation" value={sd} onChange={setSd} />
        </>
      )}
      {(proc === "t" || proc === "chisq" || proc === "f") && <Field id="p-df" label={proc === "f" ? "Numerator df" : "Degrees of freedom"} value={df} onChange={setDf} />}
      {proc === "f" && <Field id="p-df2" label="Denominator df" value={df2} onChange={setDf2} />}
      {proc === "binomial" && (
        <>
          <Field id="p-n" label="Number of trials" value={n} onChange={setN} />
          <Field id="p-p" label="Success probability" value={p} onChange={setP} />
        </>
      )}
      {proc === "binomial" && Number.isFinite(Number(n)) && Number.isFinite(Number(p)) && (
        <p className="meta-line">{t("Mean")} (np) = {formatDisplay(Number(n) * Number(p), digits)}. {t("Standard deviation")} (√npq) = {formatDisplay(Math.sqrt(Math.max(0, Number(n) * Number(p) * (1 - Number(p)))), digits)}.</p>
      )}
      </div>
      {proc === "custom" && (
        <div className="field">
          <label htmlFor="p-custom">{t("Values and probabilities, as value, probability pairs separated by semicolons")}</label>
          <input id="p-custom" value={custom} onChange={(e) => setCustom(e.target.value)} />
          {customMoments && (
            <p className="meta-line">{t("Mean")} = {formatDisplay(customMoments.mean, digits)}. {t("Standard deviation")} = {formatDisplay(customMoments.sd, digits)}.</p>
          )}
        </div>
      )}
      <div className="btnrow" role="tablist" aria-label={t("Probability view")}>
        <button type="button" role="tab" className={tab === "tail" ? undefined : "secondary"} aria-selected={tab === "tail"} onClick={() => { setTab("tail"); setKind(tail === "right" ? "right" : "left"); setDriver("x"); }}>{t("One value")}</button>
        <button type="button" role="tab" className={tab === "between" ? undefined : "secondary"} aria-selected={tab === "between"} onClick={() => { setTab("between"); setKind("between"); setDriver("x"); }}>{t("Between")}</button>
      </div>
      {tab === "tail" ? (
        <p className="prob-line">
          <span>P(X</span>
          <select
            aria-label={t("Inequality")}
            value={kind === "right" || kind === "right-strict" || kind === "equal" || kind === "left-strict" ? kind : "left"}
            onChange={(e) => {
              const next = e.target.value as AreaKind;
              setKind(next);
              setTail(next === "right" || next === "right-strict" ? "right" : "left");
              setDriver("x");
            }}
          >
            {(proc === "binomial" || proc === "custom") && <option value="equal">=</option>}
            <option value="left">≤</option>
            {(proc === "binomial" || proc === "custom") && <option value="left-strict">&lt;</option>}
            <option value="right">≥</option>
            {(proc === "binomial" || proc === "custom") && <option value="right-strict">&gt;</option>}
          </select>
          <input className="compact-input" aria-label="x" value={a} onChange={(e) => { setA(e.target.value); setDriver("x"); }} />
          <span>) =</span>
          <input className="compact-input" aria-label={t("Probability")} value={prob} onChange={(e) => { setProb(e.target.value); setDriver("prob"); }} />
        </p>
      ) : (
        <p className="prob-line">
          <span>P(</span>
          <input className="compact-input" aria-label="a" value={a} onChange={(e) => { setA(e.target.value); setDriver("x"); }} />
          <span>≤ X ≤</span>
          <input className="compact-input" aria-label="b" value={b} onChange={(e) => { setB(e.target.value); setDriver("x"); }} />
          <span>) =</span>
          <input
            className="compact-input"
            aria-label={t("Probability")}
            value={prob}
            readOnly={proc !== "normal" && proc !== "t"}
            onChange={(e) => { setProb(e.target.value); setDriver("prob"); }}
          />
        </p>
      )}
      <div className="btnrow">
        <button type="button" onClick={() => computeNow(true)}>{t("Compute")}</button>
      </div>
      <p className="note stat-math" role="status">
        <span aria-hidden="true">{result.text}</span>
        <span className="vh">{spokenProbability(spoken)}</span>
      </p>
      {chart.xs.length > 1 && (
        <DistributionChart
          title={TITLES[proc]}
          desc={areaSentence(proc, mean, sd, kind, a, b, result.probability, digits)}
          digits={digits}
          xs={chart.xs}
          ys={chart.ys}
          shade={chart.shade}
          discrete={chart.discrete}
          boundaries={boundaryMarks(kind, Number(a), Number(b))}
        />
      )}
    </div>
  );
}

function Field(props: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={props.id}>{t(props.label)}</label>
      <input id={props.id} className="compact-input" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
    </div>
  );
}

function boundaryMarks(kind: AreaKind, a: number, b: number): Array<{ x: number; label: string }> {
  if (kind === "between" || kind === "outside") {
    return [
      { x: Math.min(a, b), label: `x = ${Math.min(a, b)}` },
      { x: Math.max(a, b), label: `x = ${Math.max(a, b)}` },
    ];
  }
  return [{ x: a, label: `x = ${a}` }];
}

function areaSentence(proc: ProbProc, mean: string, sd: string, kind: AreaKind, a: string, b: string, probability: number, digits: number): string {
  const p = Number.isFinite(probability) ? formatFixed(probability, digits) : "not available";
  const model = proc === "normal" ? `Normal(mean ${mean}, SD ${sd})` : TITLES[proc];
  if (kind === "left") return `Shaded area to the left of x = ${a}, including x = ${a} for a discrete model, under ${model} is ${p}.`;
  if (kind === "left-strict") return `Shaded area for X < ${a} under ${model} is ${p}.`;
  if (kind === "equal") return `Probability that X = ${a} under ${model} is ${p}.`;
  if (kind === "right") return `Shaded area to the right of x = ${a}, including x = ${a} for a discrete model, under ${model} is ${p}.`;
  if (kind === "right-strict") return `Shaded area for X > ${a} under ${model} is ${p}.`;
  if (kind === "between") return `Shaded area between x = ${a} and x = ${b} under ${model} is ${p}.`;
  return `Shaded area outside x = ${a} and x = ${b} under ${model} is ${p}.`;
}

function requirePositive(value: number, label: string) {
  if (!(value > 0)) throw new Error(`${label} must be greater than 0.`);
}

function requireDf(value: number, label: string) {
  if (!(value > 0)) throw new Error(`${label} must be greater than 0. Degrees of freedom under 1 are allowed when they are positive, such as 0.5.`);
}

function requireBinomial(n: number, p: number) {
  if (!Number.isInteger(n) || n < 0) throw new Error("Number of trials must be an integer 0 or greater.");
  if (n > 10000) throw new Error("Number of trials must be 10,000 or fewer.");
  if (!(p >= 0 && p <= 1)) throw new Error("Success probability must be between 0 and 1.");
}

