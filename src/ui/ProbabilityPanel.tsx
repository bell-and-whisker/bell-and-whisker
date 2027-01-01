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
  inverseF,
  inverseNormal,
  inverseT,
  normalArea,
  tArea,
  type AreaKind,
} from "../stats/probability-calc";
import { formatFixed } from "../stats/format";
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
  const [lookup, setLookup] = useState<"area" | "inverse">("area");
  const [tail, setTail] = useState<"left" | "right" | "two">("left");
  const [prob, setProb] = useState("0.8413");
  const [tab, setTab] = useState<"tail" | "between">("tail");
  const [driver, setDriver] = useState<"x" | "prob">("x");
  const [custom, setCustom] = useState("0, 0.2; 1, 0.5; 2, 0.3");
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
    if (proc === "custom") return;
    const handle = window.setTimeout(() => computeLive(), 250);
    return () => window.clearTimeout(handle);
    // Live calculator follows the field edited last.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proc, mean, sd, df, df2, n, p, kind, a, b, prob, tab, driver, digits]);

  function computeLive(): { text: string; probability: number } {
    try {
      if (tab === "between" || driver === "x") {
        const area = computeArea();
        const next = { text: `${area.description.replace(/=.*/, "")}= ${formatFixed(area.probability, digits)}`, probability: area.probability };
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
      const next = { text: err instanceof Error ? err.message : "Check the inputs.", probability: NaN };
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
    requireBinomial(Number(n), Number(p));
    if (side === "left") return inverseBinomial(Number(n), Number(p), target).value;
    for (let k = 0; k <= Number(n); k++) {
      if (binomialArea(Number(n), Number(p), "right", k).probability <= target) return k;
    }
    return Number(n);
  }

  function computeNow(moveFocus = false) {
    if (proc !== "custom") {
      announce(computeLive().text);
      if (moveFocus) window.setTimeout(() => document.getElementById("results-h")?.focus(), 0);
      return;
    }
    try {
      if (lookup === "inverse") {
        const target = Number(prob);
        if (!(target > 0 && target < 1)) throw new Error("The probability must be strictly between 0 and 1.");
        const text = "Inverse lookup for a custom distribution uses the cumulative table below.";
        setComputed({ text, probability: target });
        announce(text);
        return;
      }
      const area = computeArea();
      if (!Number.isFinite(area.probability)) throw new Error("Check the inputs. The probability could not be computed.");
      const text = `${area.description.replace(/=.*/, "")}= ${formatFixed(area.probability, digits)}`;
      setComputed({ text, probability: area.probability });
      announce(text);
    } catch (err) {
      const text = err instanceof Error ? err.message : "Check the inputs.";
      setComputed({ text, probability: NaN });
      announce(text);
    } finally {
      if (moveFocus) window.setTimeout(() => document.getElementById("results-h")?.focus(), 0);
    }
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
      requireBinomial(Number(n), Number(p));
      return binomialArea(Number(n), Number(p), kind, x, y);
    }
    const pairs = custom.split(";").map((part) => part.split(",").map((s) => Number(s.trim())));
    return discreteArea(pairs.map((r) => r[0]), pairs.map((r) => r[1]), kind, x, y);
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
      const masses = binomialMasses(Number(n) || 0, Number(p));
      return { xs: masses.map((m) => m.k), ys: masses.map((m) => m.p), shade, discrete: true };
    }
    if (proc === "custom") {
      const pairs = custom.split(";").map((part) => part.split(",").map((s) => Number(s.trim()))).filter((r) => r.length >= 2);
      return { xs: pairs.map((r) => r[0]), ys: pairs.map((r) => r[1]), shade, discrete: true };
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
      </div>
      {proc === "custom" && (
        <div className="field">
          <label htmlFor="p-custom">{t("Values and probabilities, as value, probability pairs separated by semicolons")}</label>
          <input id="p-custom" value={custom} onChange={(e) => setCustom(e.target.value)} />
        </div>
      )}
      {proc !== "custom" && (
        <>
          <div className="btnrow" role="tablist" aria-label={t("Probability view")}>
            <button type="button" role="tab" className={tab === "tail" ? undefined : "secondary"} aria-selected={tab === "tail"} onClick={() => { setTab("tail"); setKind(tail === "right" ? "right" : "left"); setDriver("x"); }}>{t("One value")}</button>
            <button type="button" role="tab" className={tab === "between" ? undefined : "secondary"} aria-selected={tab === "between"} onClick={() => { setTab("between"); setKind("between"); setDriver("x"); }}>{t("Between")}</button>
          </div>
          {tab === "tail" ? (
            <p className="prob-line">
              <span>P(X</span>
              <select aria-label={t("Inequality")} value={kind === "right" ? "right" : "left"} onChange={(e) => { setKind(e.target.value as AreaKind); setTail(e.target.value as "left" | "right"); setDriver("x"); }}>
                <option value="left">≤</option>
                <option value="right">≥</option>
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
              <input className="compact-input" aria-label={t("Probability")} value={prob} readOnly />
            </p>
          )}
        </>
      )}
      {proc === "custom" && (
      <div className="field">
        <label htmlFor="p-lookup">{t("Lookup")}</label>
        <select id="p-lookup" value={lookup} onChange={(e) => setLookup(e.target.value as "area" | "inverse")}>
          <option value="area">{t("Area from a value")}</option>
          <option value="inverse">{t("Value from an area")}</option>
        </select>
      </div>
      )}
      {proc === "custom" && lookup === "area" ? (
        <>
          <div className="field">
            <label htmlFor="p-kind">{t("Area")}</label>
            <select id="p-kind" value={kind} onChange={(e) => setKind(e.target.value as AreaKind)}>
              <option value="left">{t("Left: X ≤ a")}</option>
              <option value="left-strict">{t("Left: X < a")}</option>
              <option value="equal">{t("Equal: X = a")}</option>
              <option value="right">{t("Right: X ≥ a")}</option>
              <option value="right-strict">{t("Right: X > a")}</option>
              <option value="between">{t("Between a and b")}</option>
              <option value="outside">{t("Two-tailed: outside a and b")}</option>
            </select>
          </div>
          <Field id="p-a" label="a" value={a} onChange={setA} />
          {(kind === "between" || kind === "outside") && <Field id="p-b" label="b" value={b} onChange={setB} />}
        </>
      ) : proc === "custom" ? (
        <>
          <div className="field">
            <label htmlFor="p-tail">{t("Tail")}</label>
            <select id="p-tail" value={tail} onChange={(e) => setTail(e.target.value as "left" | "right" | "two")}>
              <option value="left">{t("Left")}</option>
              <option value="right">{t("Right")}</option>
              <option value="two">{t("Two-tailed")}</option>
            </select>
          </div>
          <Field id="p-prob" label="Probability" value={prob} onChange={setProb} />
        </>
      ) : null}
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
          desc={areaSentence(proc, mean, sd, kind, a, b, result.probability, lookup, digits)}
          digits={digits}
          xs={chart.xs}
          ys={chart.ys}
          shade={chart.shade}
          discrete={chart.discrete}
          boundaries={proc === "custom" && lookup !== "area" ? [] : boundaryMarks(kind, Number(a), Number(b))}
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

function areaSentence(proc: ProbProc, mean: string, sd: string, kind: AreaKind, a: string, b: string, probability: number, lookup: "area" | "inverse", digits: number): string {
  const p = Number.isFinite(probability) ? formatFixed(probability, digits) : "not available";
  const model = proc === "normal" ? `Normal(mean ${mean}, SD ${sd})` : TITLES[proc];
  if (lookup === "inverse") return `${TITLES[proc]} inverse lookup. ${p === "not available" ? "" : ""}The requested probability is shown above.`;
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
  if (!(p >= 0 && p <= 1)) throw new Error("Success probability must be between 0 and 1.");
}

