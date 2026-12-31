# ui-v1 menu paths

Bell and Whisker uses six tool-neutral top menus. These labels are the ui-v1 contract for course materials.

## Workspace

- Workspace > Open Course Dataset
- Workspace > Import CSV
- Workspace > Export CSV
- Workspace > Add Column
- Workspace > Rename Column
- Workspace > Copy Data
- Workspace > Paste Data
- Workspace > Save Project *(next sprint)*
- Workspace > Open Project *(next sprint)*
- Workspace > Copy Shareable Link
- Workspace > Transform & Generate *(next sprint)*
- Workspace > Survey Builder & Merger *(next sprint)*
- Workspace > Help: Loading a Data File *(next sprint)*

## Describe

- Describe > Summary Measures
- Describe > Frequency Table
- Describe > Histogram
- Describe > Boxplot
- Describe > Dotplot
- Describe > Bar Chart
- Describe > Pie Chart
- Describe > Stem-and-Leaf *(next sprint)*
- Describe > Time-Series Plot *(next sprint)*
- Describe > Normal Probability Plot *(next sprint)*

## Relationships

- Relationships > Scatterplot
- Relationships > Correlation & Linear Fit
- Relationships > Contingency Table

## Inference

- Inference > One Proportion *(next sprint UI; engine ready)*
- Inference > Two Proportions *(next sprint UI; engine ready)*
- Inference > One Mean *(next sprint UI; engine ready)*
- Inference > Two Means *(next sprint UI; engine ready)*
- Inference > Paired Differences *(next sprint UI; engine ready)*
- Inference > Chi-Square Goodness-of-Fit *(next sprint UI; engine ready)*
- Inference > Chi-Square Independence *(next sprint UI; engine ready)*
- Inference > One-Way ANOVA *(next sprint UI; engine ready)*

## Probability

- Probability > Normal Distribution *(next sprint UI; engine ready)*
- Probability > Binomial Distribution *(next sprint UI; engine ready)*
- Probability > t Distribution *(next sprint UI; engine ready)*
- Probability > Chi-Square Distribution *(next sprint UI; engine ready)*
- Probability > F Distribution *(next sprint UI; engine ready)*
- Probability > Custom Discrete Distribution *(next sprint)*

## Simulate

- Simulate > Simulations Hub *(next sprint)*

## Dialog field names used in this sprint

- Column
- X variable
- Y variable
- Row variable
- Column variable
- Compute
- Cancel

## URL scheme

- `?dataset=<slug>` opens a bundled course dataset. `bikeshare` is an alias for `capital-bikeshare-rides`.
- `?data=12,15,9&name=Weights` opens one inline column.
- `?cols=Hours:1,2,3|Score:65,70,78` opens inline columns.
- `&proc=histogram&x=DurationMin` opens a procedure after the data load.
