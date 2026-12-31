import { useMemo, useState } from "react";
import {
  chiSquareGof,
  chiSquareIndependence,
  collectNumeric,
  formatNumber,
  formatPValue,
  oneMeanInterval,
  oneMeanTest,
  oneProportionInterval,
  oneProportionTest,
  oneWayAnova,
  pairedInterval,
  pairedTest,
  twoMeanInterval,
  twoMeanTest,
  twoProportionInterval,
  twoProportionTest,
  type Alternative,
} from "../stats";
import {
  anovaFromSummary,
  chiSquareIndependenceFromCounts,
  oneMeanFromSummary,
  oneMeanIntervalFromSummary,
  pairedFromSummary,
  pairedIntervalFromSummary,
  twoMeanFromSummary,
  twoMeanIntervalFromSummary,
} from "../stats/summary-inference";
import { tukeyHsd } from "../stats/tukey";
import { ModalDialog } from "./ModalDialog";

export type InferenceProc =
  | "one-prop"
  | "two-prop"
  | "one-mean"
  | "two-means"
  | "paired"
  | "gof"
  | "independence"
  | "anova";

const TITLES: Record<InferenceProc, string> = {
  "one-prop": "One Proportion",
  "two-prop": "Two Proportions",
  "one-mean": "One Mean",
  "two-means": "Two Means",
  paired: "Paired Differences",
  gof: "Chi-Square Goodness-of-Fit",
  independence: "Chi-Square Independence",
  anova: "One-Way ANOVA",
};

interface Card {
  title: string;
  settings: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  note: string;
  gaise: string;
  extra?: string;
}

function cells(columns: string[], rows: string[][], name: string): string[] {
  const i = columns.indexOf(name);
  return i < 0 ? [] : rows.map((r) => r[i] ?? "");
}

function successCount(values: string[], success: string): { x: number; n: number } {
  let x = 0;
  let n = 0;
  for (const v of values) {
    const t = v.trim();
    if (!t) continue;
    n += 1;
    if (t === success) x += 1;
  }
  return { x, n };
}

export function InferenceDialog(props: {
  proc: InferenceProc;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onResult: (card: Card) => void;
}) {
  const numeric = props.numericColumns;
  const [mode, setMode] = useState<"data" | "summary">("data");
  const [column, setColumn] = useState(numeric[0] ?? props.columns[0] ?? "");
  const [column2, setColumn2] = useState(numeric[1] ?? numeric[0] ?? "");
  const [group, setGroup] = useState(props.columns.find((c) => !numeric.includes(c)) ?? props.columns[0] ?? "");
  const [success, setSuccess] = useState("");
  const [alt, setAlt] = useState<Alternative>("two");
  const [level, setLevel] = useState("0.95");
  const [nullValue, setNullValue] = useState(props.proc === "one-prop" ? "0.5" : "0");
  const [pooled, setPooled] = useState(false);
  const [tukey, setTukey] = useState(false);
  const [summary, setSummary] = useState("15, 7.9, 1.82");
  const [error, setError] = useState<string | null>(null);
  const title = TITLES[props.proc];
  const usesSummary = props.proc !== "gof" && props.proc !== "independence";

  const successChoices = useMemo(() => {
    const set = new Set(cells(props.columns, props.rows, column).map((v) => v.trim()).filter(Boolean));
    return [...set].slice(0, 30);
  }, [column, props.columns, props.rows]);

  function compute() {
    try {
      const card = run();
      props.onResult(card);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The procedure could not be computed.");
    }
  }

  function run(): Card {
    const conf = Number(level);
    if (!(conf > 0 && conf < 1)) throw new Error("Confidence level must be between 0 and 1.");
    const mu0 = Number(nullValue);

    if (props.proc === "one-prop") {
      let x: number;
      let n: number;
      if (mode === "summary") {
        const [xs, ns, p0s] = summary.split(",").map((s) => Number(s.trim()));
        x = xs; n = ns;
        if (!(n > 0) || x < 0 || x > n) throw new Error("Enter successes, n, and p0 as three numbers.");
        const test = oneProportionTest(x, n, Number.isFinite(p0s) ? p0s : 0.5, alt);
        const ci = oneProportionInterval(x, n, conf);
        return propCard(title, test, ci, `successes = ${x}, n = ${n}, p0 = ${Number.isFinite(p0s) ? p0s : 0.5}`);
      }
      const counted = successCount(cells(props.columns, props.rows, column), success || successChoices[0] || "");
      x = counted.x; n = counted.n;
      if (n === 0) throw new Error("Choose a column and the value that counts as a success.");
      const p0 = Number(nullValue);
      const test = oneProportionTest(x, n, p0, alt);
      const ci = oneProportionInterval(x, n, conf);
      return propCard(title, test, ci, `${column} success = ${success || successChoices[0]}, p0 = ${p0}`);
    }

    if (props.proc === "two-prop") {
      let x1: number, n1: number, x2: number, n2: number;
      if (mode === "summary") {
        [x1, n1, x2, n2] = summary.split(",").map((s) => Number(s.trim()));
      } else {
        const a = successCount(cells(props.columns, props.rows, column), success || successChoices[0] || "");
        const b = successCount(cells(props.columns, props.rows, column2), success || successChoices[0] || "");
        x1 = a.x; n1 = a.n; x2 = b.x; n2 = b.n;
      }
      if (!(n1 > 0 && n2 > 0)) throw new Error("Enter both sample counts.");
      const test = twoProportionTest(x1, n1, x2, n2, alt);
      const ci = twoProportionInterval(x1, n1, x2, n2, conf);
      return {
        title,
        settings: `x1 = ${x1}, n1 = ${n1}, x2 = ${x2}, n2 = ${n2}, alternative = ${alt}, level = ${conf}`,
        columns: ["Result", "Value"],
        rows: [
          ["p̂1 − p̂2", formatNumber(test.estimate)],
          ["z", formatNumber(test.statistic)],
          ["P-value", formatPValue(test.pValue)],
          ["SE (test, pooled)", formatNumber(test.se)],
          [`${conf * 100}% CI`, `${formatNumber(ci.lower)} to ${formatNumber(ci.upper)}`],
          ["SE (interval, unpooled)", formatNumber(ci.se)],
        ],
        note: `${test.method}. ${ci.method}.`,
        gaise: "Check that both samples are random or randomized, and that each group has at least about 10 successes and 10 failures before using the normal approximation.",
      };
    }

    if (props.proc === "one-mean") {
      const test = mode === "summary"
        ? (() => {
            const [n, mean, sd] = summary.split(",").map((s) => Number(s.trim()));
            if (!(n > 1) || !(sd >= 0)) throw new Error("Enter n, mean, and SD.");
            return { test: oneMeanFromSummary(n, mean, sd, mu0, alt), ci: oneMeanIntervalFromSummary(n, mean, sd, conf), n, missing: 0 };
          })()
        : (() => {
            const col = cells(props.columns, props.rows, column);
            const sample = collectNumeric(col);
            if (sample.n < 2) throw new Error("One Mean needs at least 2 numeric values.");
            return { test: oneMeanTest(col, mu0, alt), ci: oneMeanInterval(col, conf), n: sample.n, missing: sample.missing };
          })();
      return meanCard(title, test.test, test.ci, `column or summary, H0 mean = ${mu0}, alternative = ${alt}, level = ${conf}, missing = ${test.missing}`,
        "Use a t procedure when the sample is random and the population is normal or the sample is large enough that the sampling distribution of the mean is close to normal. Look for outliers.");
    }

    if (props.proc === "two-means") {
      let test;
      let ci;
      let note: string;
      if (mode === "summary") {
        const nums = summary.split(",").map((s) => Number(s.trim()));
        if (nums.length < 6 || nums.some((v) => !Number.isFinite(v))) throw new Error("Enter n1, mean1, SD1, n2, mean2, SD2.");
        test = twoMeanFromSummary(nums[0], nums[1], nums[2], nums[3], nums[4], nums[5], alt, pooled);
        ci = twoMeanIntervalFromSummary(nums[0], nums[1], nums[2], nums[3], nums[4], nums[5], conf, pooled);
        note = `summary statistics, pooled = ${pooled ? "yes" : "no"}`;
      } else {
        const a = cells(props.columns, props.rows, column);
        const b = cells(props.columns, props.rows, column2);
        test = twoMeanTest(a, b, alt, pooled);
        ci = twoMeanInterval(a, b, conf, pooled);
        note = `${column} − ${column2}, pooled = ${pooled ? "yes" : "no"}, missing = ${test.missing ?? 0}`;
      }
      return meanCard(title, test, ci, `${note}, alternative = ${alt}, level = ${conf}`,
        "Welch’s unpooled t is the default. Use the pooled option only when equal population SDs are reasonable. Both samples should be independent.");
    }

    if (props.proc === "paired") {
      let test;
      let ci;
      let note: string;
      if (mode === "summary") {
        const [n, mean, sd] = summary.split(",").map((s) => Number(s.trim()));
        if (!(n > 1)) throw new Error("Enter n, mean difference, and SD of the differences.");
        test = pairedFromSummary(n, mean, sd, mu0, alt);
        ci = pairedIntervalFromSummary(n, mean, sd, conf);
        note = `summary of differences, H0 = ${mu0}`;
      } else {
        const a = cells(props.columns, props.rows, column);
        const b = cells(props.columns, props.rows, column2);
        const t = pairedTest(a, b, mu0, alt);
        test = t;
        ci = pairedInterval(a, b, conf);
        note = `${column} − ${column2}, pairs = ${t.nPairs}, dropped incomplete pairs = ${t.dropped}`;
      }
      return meanCard(title, test, ci, `${note}, alternative = ${alt}, level = ${conf}`,
        "Pairs must be dependent measurements on the same units. The t procedure applies to the differences. Incomplete pairs are dropped and counted.");
    }

    if (props.proc === "gof") {
      const observed = mode === "data"
        ? frequencyFromColumn(cells(props.columns, props.rows, column))
        : summary.split(",").map((s) => Number(s.trim()));
      if (observed.length < 2 || observed.some((v) => !Number.isFinite(v) || v < 0)) throw new Error("Enter at least two observed counts.");
      const result = chiSquareGof(observed);
      return {
        title,
        settings: `observed counts = ${observed.join(", ")}, equal expected counts`,
        columns: ["Category", "Observed", "Expected", "Contribution"],
        rows: observed.map((o, i) => [i + 1, o, formatNumber(result.expected[i]), formatNumber(((o - result.expected[i]) ** 2) / result.expected[i])]),
        note: `χ² = ${formatNumber(result.statistic)}, df = ${result.df}, P-value = ${formatPValue(result.pValue)}. ${result.warning ?? "All expected counts are at least 5."}`,
        gaise: "The goodness-of-fit test needs a random sample and expected counts that are not too small. The course default uses no continuity correction.",
      };
    }

    if (props.proc === "independence") {
      if (mode === "summary") {
        const counts = summary.split(";").map((row) => row.split(",").map((s) => Number(s.trim())));
        if (counts.length < 2 || counts.some((r) => r.length < 2 || r.some((v) => !Number.isFinite(v)))) {
          throw new Error("Enter counts as rows separated by semicolons, for example 10, 20; 15, 25.");
        }
        const result = chiSquareIndependenceFromCounts(counts);
        return {
          title,
          settings: "summary contingency counts",
          columns: ["Cell", "Observed", "Expected"],
          rows: counts.flatMap((row, i) => row.map((obs, j) => [`R${i + 1}C${j + 1}`, obs, formatNumber(result.expected[i][j])])),
          note: `χ² = ${formatNumber(result.statistic)}, df = ${result.df}, P-value = ${formatPValue(result.pValue)}. ${result.warning ?? "All expected counts are at least 5."}`,
          gaise: "The independence test needs a random sample or randomized experiment and expected counts that are not too small.",
        };
      }
      const result = chiSquareIndependence(cells(props.columns, props.rows, column), cells(props.columns, props.rows, group));
      return {
        title,
        settings: `${column} by ${group}`,
        columns: ["Row", "Column", "Observed", "Expected", "Contribution"],
        rows: result.table.rowLabels.flatMap((r, i) => result.table.colLabels.map((c, j) => [r, c, result.table.counts[i][j], formatNumber(result.table.expected[i][j]), formatNumber(result.table.chiSquareContrib[i][j])])),
        note: `χ² = ${formatNumber(result.statistic)}, df = ${result.df}, P-value = ${formatPValue(result.pValue)}, n = ${result.n}. ${result.warning ?? "All expected counts are at least 5."}`,
        gaise: "Check expected counts. A small expected count is a warning, not a silent failure. Association is not causation.",
      };
    }

    // ANOVA
    let anova;
    if (mode === "summary") {
      const groups = summary.split(";").map((part, i) => {
        const [n, mean, sd] = part.split(",").map((s) => Number(s.trim()));
        return { name: `Group ${i + 1}`, n, mean, sd };
      });
      if (groups.length < 2 || groups.some((g) => !(g.n > 1) || !Number.isFinite(g.mean) || !Number.isFinite(g.sd))) {
        throw new Error("Enter each group as n, mean, SD, with groups separated by semicolons.");
      }
      anova = anovaFromSummary(groups);
    } else {
      const response = cells(props.columns, props.rows, column);
      const labels = cells(props.columns, props.rows, group);
      const buckets = new Map<string, string[]>();
      for (let i = 0; i < Math.min(response.length, labels.length); i++) {
        const g = labels[i].trim();
        if (!g) continue;
        const list = buckets.get(g) ?? [];
        list.push(response[i]);
        buckets.set(g, list);
      }
      if (buckets.size < 2) {
        // Wide layout: each numeric column is a group.
        anova = oneWayAnova(numeric.map((name) => ({ name, cells: cells(props.columns, props.rows, name) })));
      } else {
        anova = oneWayAnova([...buckets.entries()].map(([name, groupCells]) => ({ name, cells: groupCells })));
      }
    }
    const rows: Array<Array<string | number>> = [
      ["Between groups", anova.dfBetween, formatNumber(anova.ssBetween), formatNumber(anova.msBetween), formatNumber(anova.f), formatPValue(anova.pValue)],
      ["Within groups", anova.dfWithin, formatNumber(anova.ssWithin), formatNumber(anova.msWithin), "—", "—"],
    ];
    let extra = anova.groups.map((g) => `${g.name}: n = ${g.n}, mean = ${formatNumber(g.mean)}, SD = ${formatNumber(g.sd)}`).join(" · ");
    if (tukey) {
      const pairs = tukeyHsd(anova.groups, anova.msWithin, anova.dfWithin, conf);
      extra += ". Tukey HSD: " + pairs.map((p) => `${p.group1} − ${p.group2} = ${formatNumber(p.diff)}, P = ${formatPValue(p.pValue)}`).join("; ");
    }
    return {
      title,
      settings: `ANOVA, Tukey HSD = ${tukey ? "yes" : "no"}, level = ${conf}`,
      columns: ["Source", "df", "SS", "MS", "F", "P-value"],
      rows,
      note: extra,
      gaise: "One-way ANOVA assumes independent groups, roughly normal responses or large samples, and similar spreads. Tukey HSD stays off unless you check the box.",
    };
  }

  return (
    <ModalDialog labelledBy="inf-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="inf-h">{title}</h2>
      {usesSummary && (
        <fieldset className="survey-q">
          <legend>Input</legend>
          <label className="check"><input type="radio" name="inf-mode" checked={mode === "data"} onChange={() => setMode("data")} /> With data</label>
          <label className="check"><input type="radio" name="inf-mode" checked={mode === "summary"} onChange={() => setMode("summary")} /> With summary</label>
        </fieldset>
      )}
      {mode === "data" && props.proc !== "anova" && props.proc !== "independence" && props.proc !== "gof" && (
        <div className="field">
          <label htmlFor="inf-col">{props.proc === "two-means" || props.proc === "paired" || props.proc === "two-prop" ? "First column" : "Column"}</label>
          <select id="inf-col" value={column} onChange={(e) => setColumn(e.target.value)}>
            {(props.proc.includes("prop") ? props.columns : numeric).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {mode === "data" && (props.proc === "two-means" || props.proc === "paired" || props.proc === "two-prop") && (
        <div className="field">
          <label htmlFor="inf-col2">Second column</label>
          <select id="inf-col2" value={column2} onChange={(e) => setColumn2(e.target.value)}>
            {(props.proc === "two-prop" ? props.columns : numeric).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {mode === "data" && (props.proc === "gof") && (
        <div className="field">
          <label htmlFor="inf-gof">Column of categories</label>
          <select id="inf-gof" value={column} onChange={(e) => setColumn(e.target.value)}>
            {props.columns.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {mode === "data" && (props.proc === "independence" || props.proc === "anova") && (
        <>
          <div className="field">
            <label htmlFor="inf-resp">{props.proc === "anova" ? "Response column" : "Row variable"}</label>
            <select id="inf-resp" value={column} onChange={(e) => setColumn(e.target.value)}>
              {(props.proc === "anova" ? numeric : props.columns).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="inf-group">{props.proc === "anova" ? "Group column" : "Column variable"}</label>
            <select id="inf-group" value={group} onChange={(e) => setGroup(e.target.value)}>
              {props.columns.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </>
      )}
      {mode === "data" && (props.proc === "one-prop" || props.proc === "two-prop") && (
        <div className="field">
          <label htmlFor="inf-success">Success value</label>
          <input id="inf-success" value={success} onChange={(e) => setSuccess(e.target.value)} placeholder={successChoices[0] ?? "Yes"} />
        </div>
      )}
      {mode === "summary" && usesSummary && (
        <div className="field">
          <label htmlFor="inf-sum">Summary values</label>
          <input id="inf-sum" value={summary} onChange={(e) => setSummary(e.target.value)} />
          <p className="meta-line">{summaryHint(props.proc)}</p>
        </div>
      )}
      {props.proc === "gof" && (
        <div className="field">
          <label htmlFor="inf-gof-sum">Or enter observed counts, separated by commas</label>
          <input id="inf-gof-sum" value={summary} onChange={(e) => { setSummary(e.target.value); setMode("summary"); }} />
        </div>
      )}
      {(props.proc === "one-prop" || props.proc === "one-mean" || props.proc === "paired") && (
        <div className="field">
          <label htmlFor="inf-null">{props.proc === "one-prop" ? "Null proportion p0" : "Null value"}</label>
          <input id="inf-null" value={nullValue} onChange={(e) => setNullValue(e.target.value)} />
        </div>
      )}
      {props.proc !== "gof" && props.proc !== "independence" && props.proc !== "anova" && (
        <div className="field">
          <label htmlFor="inf-alt">Alternative</label>
          <select id="inf-alt" value={alt} onChange={(e) => setAlt(e.target.value as Alternative)}>
            <option value="two">Two-sided</option>
            <option value="less">Less than</option>
            <option value="greater">Greater than</option>
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="inf-level">Confidence level</label>
        <input id="inf-level" value={level} onChange={(e) => setLevel(e.target.value)} />
      </div>
      {props.proc === "two-means" && (
        <label className="check"><input type="checkbox" checked={pooled} onChange={(e) => setPooled(e.target.checked)} /> Use pooled variance</label>
      )}
      {props.proc === "anova" && (
        <label className="check"><input type="checkbox" checked={tukey} onChange={(e) => setTukey(e.target.checked)} /> Tukey HSD</label>
      )}
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="btnrow">
        <button type="button" onClick={compute}>Compute</button>
        <button type="button" className="secondary" onClick={props.onClose}>Cancel</button>
      </div>
    </ModalDialog>
  );
}

export function InferenceResult({ card }: { card: Card }) {
  const text = [card.columns.join("\t"), ...card.rows.map((r) => r.join("\t"))].join("\n");
  return (
    <div>
      <p className="meta-line">{card.settings}</p>
      <div className="tablewrap" tabIndex={0} role="region" aria-label={card.title}>
        <table>
          <caption>{card.title}</caption>
          <thead><tr>{card.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {card.rows.map((r, i) => <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <p className="meta-line">{card.note}</p>
      <div className="gaise-box"><strong>Conditions &amp; Scope (GAISE):</strong> {card.gaise}</div>
      <button type="button" className="secondary" onClick={() => void navigator.clipboard.writeText(text)}>Copy table</button>
    </div>
  );
}

export type { Card as InferenceCard };

function frequencyFromColumn(values: string[]): number[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    const t = v.trim();
    if (!t) continue;
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.values()];
}

function summaryHint(proc: InferenceProc): string {
  if (proc === "one-prop") return "Enter successes, n, p0.";
  if (proc === "two-prop") return "Enter x1, n1, x2, n2.";
  if (proc === "one-mean" || proc === "paired") return "Enter n, mean, SD.";
  if (proc === "two-means") return "Enter n1, mean1, SD1, n2, mean2, SD2.";
  if (proc === "anova") return "Enter each group as n, mean, SD, separated by semicolons.";
  if (proc === "independence") return "Enter counts as rows separated by semicolons.";
  return "Enter counts separated by commas.";
}

function propCard(title: string, test: ReturnType<typeof oneProportionTest>, ci: ReturnType<typeof oneProportionInterval>, settings: string): Card {
  return {
    title,
    settings,
    columns: ["Result", "Value"],
    rows: [
      ["p̂", formatNumber(test.estimate)],
      ["z", formatNumber(test.statistic)],
      ["P-value", formatPValue(test.pValue)],
      ["SE (test, uses p0)", formatNumber(test.se)],
      [`${ci.level * 100}% CI`, `${formatNumber(ci.lower)} to ${formatNumber(ci.upper)}`],
      ["SE (interval, uses p̂)", formatNumber(ci.se)],
    ],
    note: `${test.method}. ${ci.method}.`,
    gaise: "The test standard error uses p0. The Wald interval uses p̂. Check a random sample and at least about 10 successes and 10 failures.",
  };
}

function meanCard(
  title: string,
  test: { estimate: number; statistic: number; df?: number; pValue: number; se: number; method: string },
  ci: { level: number; lower: number; upper: number; method: string },
  settings: string,
  gaise: string,
): Card {
  return {
    title,
    settings,
    columns: ["Result", "Value"],
    rows: [
      ["Estimate", formatNumber(test.estimate)],
      ["t", formatNumber(test.statistic)],
      ["df", test.df === undefined ? "—" : formatNumber(test.df)],
      ["P-value", formatPValue(test.pValue)],
      ["SE", formatNumber(test.se)],
      [`${ci.level * 100}% CI`, `${formatNumber(ci.lower)} to ${formatNumber(ci.upper)}`],
    ],
    note: `${test.method}. ${ci.method}.`,
    gaise,
  };
}
