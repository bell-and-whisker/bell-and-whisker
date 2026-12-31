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

const BUNDLED = new Set([
  "03-central-limit-theorem.html",
  "06-correlation-and-outliers.html",
  "09-graph-builder-bin-width.html",
]);

export function SimulateHub() {
  return (
    <div>
      <p>These simulations run from this site. No outside host is used. Three simulation files were included with the course materials; the other ten are listed so the hub matches the course set, and each missing file is marked.</p>
      <ul className="dataset-list">
        {SIMS.map((sim) => (
          <li key={sim.file}>
            {BUNDLED.has(sim.file) ? (
              <a href={`./simulations/${sim.file}`}>{sim.title}</a>
            ) : (
              <span>{sim.title} — file not included in this build</span>
            )}
            <span className="meta-line"> {sim.topic}</span>
          </li>
        ))}
      </ul>
      <p><a href="./simulations/index.html">Open the simulations index</a></p>
    </div>
  );
}
