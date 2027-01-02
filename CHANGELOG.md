# Changelog

Menu and procedure labels are a course contract. If a label in `src/ui/menus.ts` changes, add an entry here in the same change. The unit test `tests/unit/menu-changelog.test.ts` fails when the label list and this file disagree.

## 2027-01-01

- The course dataset modal styles the catalog link and shows a scroll cue. Paired-difference symbols use subscripts. The Normal curve drops the unlabeled y-axis line, and the Binomial calculator shows mean and SD. Menu labels did not change.
- Discrete calculators add =, <, and >. Confidence-interval mode hides the hypothesis test. Grid paste, undo, Chromebook layout, histogram bins, and missing-value notes are corrected. Frequency Table labels the existing grouped class-interval option. Menu labels did not change.
- Analysis output owns the results panel after a probability calculator or the legacy survey builder. Displayed numbers use half-up rounding. A generic CSV with an `id` column is not treated as a Canvas survey. Menu labels did not change.
- Added `Inference > Sample Size and Margin of Error`.
- Label fingerprint: `dd5f20e463b5c4ed`
- Chart PNG export buttons show PNG 2x and PNG 3x, with the full export names on the accessible labels. Menu labels did not change.
- Columns are renamed from the header. Resize adds or removes rows or columns. Trailing blank cells are not counted as missing. Menu labels did not change.
- Removed the publisher disclaimer from the footer and docs, and removed the old numeric dataset-id map. Menu labels did not change.
- Simulate dialogs and the Normal Distribution calculator show an error and can be opened again if their script fails to load. Correlation charts no longer share one clip path. Menu labels did not change.
- The data grid uses arrow keys and Tab to move between cells and column headers. Enter or F2 renames a focused header or edits a cell. Escape, then Tab, leaves the grid. Menu labels did not change.
- Summary Measures, Boxplot, and Scatterplot can group by a categorical column. Scatterplot groups use both color and shape, with a legend. Menu labels did not change.
- Where and Graph labels start collapsed. Chart export rows include Copy link and Copy steps. Menu labels did not change.

- Recorded the ui-v1 menu and procedure labels in `docs/menu-paths.md`.
- Label fingerprint: `7169fef4b93ceb0a`
- Removed `Workspace > Projector Mode`. Old `?projector=1` and `?present=1` links open the normal view.
- Label fingerprint: `466982711ca0dd28`
- Transform & Generate can write binomial counts and discrete uniform integers to a new column. Menu labels did not change.
- Draw random sample now writes `Sample(column)` values beside the original rows. Several samples can store a mean, median, or sum for each sample. A Where condition limits the rows that can be drawn, and a new seed can be chosen for each run. Menu labels did not change.
- Contingency Table and Chi-Square Independence can use a table of summary counts. Menu labels did not change.
- Chi-Square Goodness-of-Fit can use claimed proportions, expected counts, or a column of expected proportions. Menu labels did not change.
- Summary Measures shows variance, range, sum, mode, and coefficient of variation, and can summarize several columns in one run. Menu labels did not change.
- Procedures can use a Where condition without changing the table. Filter can be undone. Menu labels did not change.
- Two Means and Two Proportions can use one value column and a group column. Menu labels did not change.
- Tab from the last grid cell leaves the grid even when the next cell focus was still pending. Menu labels did not change.
- Custom Discrete Distribution shows the mean and standard deviation of the entered distribution. Menu labels did not change.
- Club theme uses the aggressive glow treatment. Headings stay real case in the page and are shown in capitals with CSS. Menu labels did not change.
- Added `Workspace > New Table` and `Simulate > Sampling Distribution`. Frequency Table can bin numeric values. Bar and pie charts can use summary counts and Pareto order. Random data can simulate a normal or exponential distribution and store sample means. Two tables can stay open.
- Label fingerprint: `3dda3b9834573f2a`
- Correlation and Linear Fit can predict Y at a chosen X, with the mean-response and prediction intervals. Graphs can use an edited title and axis labels. Menu labels did not change.

Current labels:

- Workspace
- Workspace > Open Course Dataset
- Workspace > New Table
- Workspace > Import CSV
- Workspace > Import Canvas survey results
- Workspace > Export CSV
- Workspace > Add Column
- Workspace > Rename Column
- Workspace > Copy Data
- Workspace > Paste Data
- Workspace > Save Project
- Workspace > Open Project
- Workspace > Copy Shareable Link
- Workspace > Comfortable rows
- Workspace > Spanish mode
- Workspace > Transform & Generate
- Workspace > Sort
- Workspace > Filter
- Workspace > Survey Builder & Merger (legacy)
- Workspace > Help: Loading a Data File
- Workspace > Help: Saving a File
- Workspace > Help: Installing the App
- Describe
- Describe > Summary Measures
- Describe > Frequency Table
- Describe > Histogram
- Describe > Boxplot
- Describe > Dotplot
- Describe > Bar Chart
- Describe > Pie Chart
- Describe > Stem-and-Leaf
- Describe > Time-Series Plot
- Describe > Normal Probability Plot
- Relationships
- Relationships > Scatterplot
- Relationships > Correlation & Linear Fit
- Relationships > Contingency Table
- Inference
- Inference > One Proportion
- Inference > Two Proportions
- Inference > One Mean
- Inference > Two Means
- Inference > Paired Differences
- Inference > Chi-Square Goodness-of-Fit
- Inference > Chi-Square Independence
- Inference > One-Way ANOVA
- Inference > Sample Size and Margin of Error
- Probability
- Probability > Normal Distribution
- Probability > Binomial Distribution
- Probability > t Distribution
- Probability > Chi-Square Distribution
- Probability > F Distribution
- Probability > Custom Discrete Distribution
- Simulate
- Simulate > Coin Flips
- Simulate > Dice Rolls
- Simulate > Card Draws
- Simulate > Outlier Demo
- Simulate > Sampling Distribution
- Simulate > Simulations Hub
