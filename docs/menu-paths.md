# ui-v1 menu paths

Bell and Whisker uses six tool-neutral top menus. These labels are the ui-v1 contract for course materials.

## Workspace

- Workspace > Open Course Dataset
- Workspace > New Table
- Workspace > Import CSV
- Workspace > Import Canvas survey results
- Workspace > Export CSV
- Workspace > Add Column
- Workspace > Rename Column
- Rename a column by double-clicking its header, or by focusing the header and pressing Enter or F2. Escape cancels.
- Workspace > Copy Data
- Workspace > Paste Data
- Workspace > Save Project
- Workspace > Open Project
- Workspace > Copy Shareable Link
- Workspace > Comfortable rows
- Workspace > Spanish mode
- Workspace > Transform & Generate
- Workspace > Transform & Generate > Draw random sample
- Workspace > Transform & Generate > Binomial counts
- Workspace > Transform & Generate > Discrete uniform
- Workspace > Sort
- Workspace > Filter
- Workspace > Survey Builder & Merger (legacy)
- Workspace > Help: Loading a Data File
- Workspace > Help: Saving a File
- Workspace > Help: Installing the App

## Describe

- Describe > Summary Measures
- Describe > Summary Measures, several columns
- Describe > Frequency Table
- Describe > Histogram
- Describe > Boxplot
- Describe > Dotplot
- Describe > Bar Chart
- Describe > Pie Chart
- Describe > Stem-and-Leaf
- Describe > Time-Series Plot
- Describe > Normal Probability Plot

## Relationships

- Relationships > Scatterplot
- Relationships > Correlation & Linear Fit
- Relationships > Contingency Table
- Relationships > Contingency Table, With summary

## Inference

- Inference > One Proportion
- Inference > Two Proportions
- Inference > One Mean
- Inference > Two Means
- Inference > Paired Differences
- Inference > Chi-Square Goodness-of-Fit
- Inference > Chi-Square Goodness-of-Fit, claimed proportions
- Inference > Chi-Square Independence
- Inference > Chi-Square Independence, With summary
- Inference > One-Way ANOVA
- Inference > Sample Size and Margin of Error

## Probability

- Probability > Normal Distribution
- Probability > Binomial Distribution
- Probability > t Distribution
- Probability > Chi-Square Distribution
- Probability > F Distribution
- Probability > Custom Discrete Distribution

## Simulate

- Simulate > Coin Flips
- Simulate > Dice Rolls
- Simulate > Card Draws
- Simulate > Outlier Demo
- Simulate > Sampling Distribution
- Simulate > Simulations Hub

## Dialog field names used in this sprint

- Column
- X variable
- Y variable
- Row variable
- Column variable
- Data layout
- One column and a group column
- Group 1
- Group 2
- Compute
- Cancel
- Sample size
- Number of samples
- Columns to sample
- Where
- Where column
- Group by (optional)
- Undo filter
- Use a new seed
- Number of trials
- Success probability
- Minimum
- Maximum
- With summary
- Row label column
- Count columns
- Expected
- Claimed proportions
- Open table
- Bin numerical values
- Start at
- Width
- Order by count descending
- Distribution
- Store sample means
- Graph title
- Horizontal axis label
- Vertical axis label
- Predict Y at X

## URL scheme

- Old links that include `?projector=1` or `?present=1` open the normal view. Those flags are ignored.
- `?dataset=<slug>` opens a bundled course dataset. Replaced slugs, including `bikeshare`, `lab-measles-vaccine-coverage-by-country`, `astrological-signs`, `happiness-by-age-group`, and `chick-weights-by-feed`, show a replacement notice with a link to the new slug.
- `?data=<id>` opens the same bundled dataset. The permanent ID is the slug. `?catalog=1` lists every current ID, name, and column.
- `?data=12,15,9&name=Weights` opens one inline column. Versioned inline tables are documented in `docs/data-url-format.md`.
- `?cols=Hours:1,2,3|Score:65,70,78` opens inline columns.
- `&proc=histogram&x=DurationMin` opens a procedure after the data load.
