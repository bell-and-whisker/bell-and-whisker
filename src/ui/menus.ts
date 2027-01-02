export interface MenuItem {
  id: string;
  label: string;
  proc?: string;
  sprint2?: boolean;
}

export interface MenuGroup {
  label: string;
  items: MenuItem[];
}

export interface MenuDef {
  id: string;
  label: string;
  items: MenuItem[];
  groups?: MenuGroup[];
}

export const MENUS: MenuDef[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      { id: "open-dataset", label: "Open Course Dataset", proc: "open-dataset" },
      { id: "new-table", label: "New Table", proc: "new-table" },
      { id: "import-csv", label: "Import CSV", proc: "import-csv" },
      { id: "import-canvas-survey", label: "Import Canvas survey results", proc: "import-canvas-survey" },
      { id: "export-csv", label: "Export CSV", proc: "export-csv" },
      { id: "add-column", label: "Add Column", proc: "add-column" },
      { id: "rename-column", label: "Rename Column", proc: "rename-column" },
      { id: "copy-data", label: "Copy Data", proc: "copy-data" },
      { id: "paste-data", label: "Paste Data", proc: "paste-data" },
      { id: "save-project", label: "Save Project", proc: "save-project" },
      { id: "open-project", label: "Open Project", proc: "open-project" },
      { id: "share-link", label: "Copy Shareable Link", proc: "share-link" },
      { id: "row-density", label: "Comfortable rows", proc: "row-density" },
      { id: "language", label: "Spanish mode", proc: "language" },
      { id: "transform", label: "Transform & Generate", proc: "transform" },
      { id: "sort", label: "Sort", proc: "transform" },
      { id: "filter", label: "Filter", proc: "transform" },
      { id: "survey", label: "Survey Builder & Merger (legacy)", proc: "survey" },
      { id: "help-load", label: "Help: Loading a Data File", proc: "help-load" },
      { id: "help-save", label: "Help: Saving a File", proc: "help-save" },
      { id: "help-install", label: "Help: Installing the App", proc: "help-install" },
    ],
    groups: [
      {
        label: "Files",
        items: [
          { id: "open-dataset", label: "Open Course Dataset", proc: "open-dataset" },
          { id: "new-table", label: "New Table", proc: "new-table" },
          { id: "import-csv", label: "Import CSV", proc: "import-csv" },
          { id: "import-canvas-survey", label: "Import Canvas survey results", proc: "import-canvas-survey" },
          { id: "export-csv", label: "Export CSV", proc: "export-csv" },
          { id: "save-project", label: "Save Project", proc: "save-project" },
          { id: "open-project", label: "Open Project", proc: "open-project" },
          { id: "share-link", label: "Copy Shareable Link", proc: "share-link" },
        ],
      },
      {
        label: "Table",
        items: [
          { id: "add-column", label: "Add Column", proc: "add-column" },
          { id: "rename-column", label: "Rename Column", proc: "rename-column" },
          { id: "copy-data", label: "Copy Data", proc: "copy-data" },
          { id: "paste-data", label: "Paste Data", proc: "paste-data" },
          { id: "transform", label: "Transform & Generate", proc: "transform" },
          { id: "sort", label: "Sort", proc: "transform" },
          { id: "filter", label: "Filter", proc: "transform" },
        ],
      },
      {
        label: "Settings",
        items: [
          { id: "row-density", label: "Comfortable rows", proc: "row-density" },
          { id: "language", label: "Spanish mode", proc: "language" },
        ],
      },
      {
        label: "Survey",
        items: [
          { id: "survey", label: "Survey Builder & Merger (legacy)", proc: "survey" },
        ],
      },
      {
        label: "Help",
        items: [
          { id: "help-load", label: "Help: Loading a Data File", proc: "help-load" },
          { id: "help-save", label: "Help: Saving a File", proc: "help-save" },
          { id: "help-install", label: "Help: Installing the App", proc: "help-install" },
        ],
      },
    ],
  },
  {
    id: "describe",
    label: "Describe",
    items: [
      { id: "summary", label: "Summary Measures", proc: "summary" },
      { id: "frequency", label: "Frequency Table", proc: "frequency" },
      { id: "histogram", label: "Histogram", proc: "histogram" },
      { id: "boxplot", label: "Boxplot", proc: "boxplot" },
      { id: "dotplot", label: "Dotplot", proc: "dotplot" },
      { id: "bar", label: "Bar Chart", proc: "bar" },
      { id: "pie", label: "Pie Chart", proc: "pie" },
      { id: "stem", label: "Stem-and-Leaf", proc: "stem" },
      { id: "timeseries", label: "Time-Series Plot", proc: "timeseries" },
      { id: "qq", label: "Normal Probability Plot", proc: "qq" },
    ],
  },
  {
    id: "relationships",
    label: "Relationships",
    items: [
      { id: "scatter", label: "Scatterplot", proc: "scatter" },
      { id: "regression", label: "Correlation & Linear Fit", proc: "regression" },
      { id: "contingency", label: "Contingency Table", proc: "contingency" },
    ],
  },
  {
    id: "inference",
    label: "Inference",
    items: [
      { id: "one-prop", label: "One Proportion", proc: "one-prop" },
      { id: "two-prop", label: "Two Proportions", proc: "two-prop" },
      { id: "one-mean", label: "One Mean", proc: "one-mean" },
      { id: "two-means", label: "Two Means", proc: "two-means" },
      { id: "paired", label: "Paired Differences", proc: "paired" },
      { id: "gof", label: "Chi-Square Goodness-of-Fit", proc: "gof" },
      { id: "independence", label: "Chi-Square Independence", proc: "independence" },
      { id: "anova", label: "One-Way ANOVA", proc: "anova" },
      { id: "sample-size", label: "Sample Size and Margin of Error", proc: "sample-size" },
    ],
  },
  {
    id: "probability",
    label: "Probability",
    items: [
      { id: "normal", label: "Normal Distribution", proc: "normal" },
      { id: "binomial", label: "Binomial Distribution", proc: "binomial" },
      { id: "t", label: "t Distribution", proc: "t" },
      { id: "chisq", label: "Chi-Square Distribution", proc: "chisq" },
      { id: "f", label: "F Distribution", proc: "f" },
      { id: "custom", label: "Custom Discrete Distribution", proc: "custom" },
    ],
  },
  {
    id: "simulate",
    label: "Simulate",
    items: [
      { id: "coins", label: "Coin Flips", proc: "coins" },
      { id: "dice", label: "Dice Rolls", proc: "dice" },
      { id: "cards", label: "Card Draws", proc: "cards" },
      { id: "outlier", label: "Outlier Demo", proc: "outlier" },
      { id: "sampling-dist", label: "Sampling Distribution", proc: "sampling-dist" },
      { id: "hub", label: "Simulations Hub", proc: "hub" },
    ],
  },
];
