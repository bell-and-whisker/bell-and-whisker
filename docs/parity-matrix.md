# Spec and course parity matrix

This matrix maps `01-spec.md` and the StatCrunch paths used by the course (`statcrunch-url-map.csv`, `links.csv`, `lab-links.csv`, `statcrunch-verified.md`, `LIVE-RESULTS.md`) to Bell and Whisker.

Status is **done**, **partial**, or **missing**. Out-of-scope items are listed at the end and are not counted as missing course work.

## Counts

| Status | Count |
|---|---:|
| Done | 45 |
| Partial | 0 |
| Missing | 0 |
| Skipped, out of intro-stats scope | 8 |

## Workspace and data

| Course or spec item | Bell and Whisker | Status | Test |
|---|---|---|---|
| Open course dataset, including `?dataset=` links from the URL map | Workspace > Open Course Dataset | done | `tests/e2e/a11y.spec.ts` |
| Import CSV | Workspace > Import CSV | done | `tests/e2e/saving.spec.ts` |
| Export CSV | Workspace > Export CSV | done | `tests/e2e/saving.spec.ts` |
| Save and open project | Workspace > Save Project / Open Project | done | `tests/e2e/saving.spec.ts` |
| Copy shareable link | Workspace > Copy Shareable Link | done | `tests/e2e/saving.spec.ts` |
| Paste and copy data | Workspace > Paste Data / Copy Data | done | `tests/e2e/keyboard.spec.ts` |
| Compute expression, including `comb` and `perm` | Workspace > Transform & Generate | done | `tests/unit/transform.test.ts` |
| Bin column | Transform & Generate > Bin column | done | `tests/unit/transform.test.ts` |
| Recode column | Transform & Generate > Recode column | done | `tests/e2e/parity.spec.ts` |
| Stack and unstack | Transform & Generate | done | `tests/unit/transform.test.ts` |
| Sort | Transform & Generate > Sort | done | `tests/e2e/parity.spec.ts` |
| Subset or filter by condition | Transform & Generate > Filter | done | `tests/unit/transform.test.ts` |
| Draw random sample, sequence, random data | Transform & Generate > Draw random sample | done | `tests/unit/sampling.test.ts` |
| Survey builder and merger | Workspace > Survey Builder & Merger | done | `tests/e2e/survey.spec.ts` |
| 50,000-row grid | Data grid | done | `tests/e2e/benchmark.spec.ts` |

## Describe

| Course or spec item | Bell and Whisker | Status | Test |
|---|---|---|---|
| Summary measures | Describe > Summary Measures | done | `tests/unit/correctness-datasets.test.ts` |
| Grouped summary stats | Summary Measures, Group by | done | `tests/e2e/a11y-deep.spec.ts` |
| Custom percentiles | Summary Measures includes a percentile box from 0 to 100, using the textbook locator | done | `tests/unit/parity-gaps.test.ts` |
| Frequency table with counts, relative frequency, percent, and cumulative columns | Describe > Frequency Table | done | `tests/e2e/parity.spec.ts` |
| Frequency order and “Other” grouping | Table is sorted by value; Other can group categories below a frequency or beyond the top N | done | `tests/unit/parity-gaps.test.ts` |
| Histogram, bin start and width | Describe > Histogram | done | `tests/e2e/graphs.spec.ts` |
| Histogram and dotplot mean and median markers | Mark mean and Mark median, off by default | done | `tests/e2e/graph-markers.spec.ts` |
| Histogram relative frequency and density | Histogram scale can be frequency, relative frequency, or density | done | `tests/e2e/parity.spec.ts` |
| Dotplot | Describe > Dotplot | done | `tests/e2e/graphs.spec.ts` |
| Stem-and-leaf | Describe > Stem-and-Leaf | done | `tests/e2e/a11y-deep.spec.ts` |
| Boxplot, including side-by-side groups | Describe > Boxplot, Group by | done | `tests/e2e/graphs.spec.ts` |
| Bar and pie charts | Describe > Bar Chart / Pie Chart | done | `tests/e2e/graphs.spec.ts` |
| Time-series plot | Describe > Time-Series Plot | done | `tests/e2e/a11y-deep.spec.ts` |
| Normal probability plot | Describe > Normal Probability Plot | done | `tests/e2e/a11y-deep.spec.ts` |
| Graph SVG and PNG export with alt text | Export SVG, Export PNG 2x, Export PNG 3x | done | `tests/e2e/parity.spec.ts` |
| Copy output table as CSV | Copy table as CSV | done | `tests/e2e/parity.spec.ts` |

## Relationships

| Course or spec item | Bell and Whisker | Status | Test |
|---|---|---|---|
| Scatterplot | Relationships > Scatterplot | done | `tests/e2e/a11y-deep.spec.ts` |
| Scatterplot group by | Scatterplot, Group by | done | `tests/e2e/parity.spec.ts` |
| Correlation and linear fit | Relationships > Correlation & Linear Fit | done | `tests/e2e/graphs.spec.ts` |
| Residual plot | Shown under the fitted line | done | `tests/e2e/parity.spec.ts` |
| Regression with a categorical group | Correlation & Linear Fit, Group by | done | `tests/unit/transform.test.ts` |
| Contingency table with row, column, and total percents | Relationships > Contingency Table | done | `tests/e2e/a11y.spec.ts` |

## Inference, probability, and simulation

| Course or spec item | Bell and Whisker | Status | Test |
|---|---|---|---|
| One and two proportions | Inference | done | `tests/unit/correctness-datasets.test.ts` |
| One mean, two means, paired t | Inference | done | `tests/e2e/inference.spec.ts` |
| Chi-square goodness of fit and independence | Inference | done | `tests/unit/correctness-datasets.test.ts` |
| One-way ANOVA | Inference > One-Way ANOVA | done | `tests/unit/correctness-datasets.test.ts` |
| Optional Tukey HSD | ANOVA dialog checkbox | done | `tests/unit/sprint2-stats.test.ts` |
| Normal, t, chi-square, F, binomial, custom calculators | Probability | done | `tests/e2e/a11y-deep.spec.ts` |
| Simulations hub and 13 course simulations | Simulate > Simulations Hub | done | `tests/e2e/simulations.spec.ts` |
| Coin flips, dice rolls, and card draws | Simulate > Coin Flips, Dice Rolls, Card Draws | done | `tests/e2e/simulators.spec.ts` |
| Embed and 320 px reflow | App chrome | done | `tests/e2e/embed.spec.ts` |

## Partial items left as they are

None. The percentile box, frequency Other bucket, and histogram scales are in the app. Frequency tables stay sorted by value.

## Skipped, out of intro-stats scope

- StatCrunch accounts, upload, and share links.
- Two-way ANOVA, repeated-measures ANOVA, Levene and Brown-Forsythe tests.
- Multiple regression and logistic regression.
- Nonparametric tests.
- Power and sample-size calculators. They are not in `01-spec.md`.
- Bootstrap confidence intervals and a standalone randomization-test procedure. The course randomization work is the existing simulation.
- Applets other than the 13 course simulations.
- Scripting console.
