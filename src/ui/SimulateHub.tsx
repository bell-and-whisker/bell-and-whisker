import { assetUrl } from "../base-url";
import { t } from "../i18n/runtime";
import { Phrase } from "../i18n/Phrase";

const SIMS = [
  { file: "07-formula-balance-scale.html", title: "Formula Balance Scale", topic: "Foundations" },
  { file: "08-variable-sorter-question-builder.html", title: "Variable Sorter and Question Builder", topic: "Types of data" },
  { file: "02-population-grid-sampling.html", title: "Population Grid Sampling", topic: "Sampling" },
  { file: "09-graph-builder-bin-width.html", title: "Graph Builder and Bin-Width Studio", topic: "Graphs" },
  { file: "10-mean-median-balance-point.html", title: "Mean, Median, and the Balance Point", topic: "Descriptive statistics" },
  { file: "01-law-of-large-numbers.html", title: "Law of Large Numbers", topic: "Probability" },
  { file: "11-distribution-builder-expected-value.html", title: "Distribution Builder", topic: "Probability distributions" },
  { file: "03-central-limit-theorem.html", title: "Central Limit Theorem", topic: "Sampling distributions" },
  { file: "06-correlation-and-outliers.html", title: "Regression Studio", topic: "Correlation" },
  { file: "04-confidence-intervals.html", title: "Confidence Interval Capture Rate", topic: "Confidence intervals" },
  { file: "05-randomization-hypothesis-test.html", title: "Randomization Hypothesis Test", topic: "Hypothesis testing" },
  { file: "12-chi-square-mosaic-contributions.html", title: "Two-Way Table Mosaic", topic: "Chi-square" },
  { file: "13-anova-between-within-variation.html", title: "Between vs. Within Variation", topic: "ANOVA" },
];

export function SimulateHub() {
  return (
    <div>
      <p>{t("All 13 course simulations run from this site. Each page links back to Bell and Whisker. No outside host is used.")}</p>
      <ul className="dataset-list">
        {SIMS.map((sim) => (
          <li key={sim.file}>
            <a href={assetUrl(`simulations/${sim.file}`)} lang="en">{sim.title}</a>
            <span className="meta-line"> <Phrase text={sim.topic} /></span>
          </li>
        ))}
      </ul>
      <p><a href={assetUrl("simulations/index.html")}>{t("Open the simulations index")}</a></p>
    </div>
  );
}
