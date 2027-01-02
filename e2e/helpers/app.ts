import { expect, type Page } from "@playwright/test";
import type { DecimalSetting } from "./exact-round";

export const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:4173";

export async function gotoDataset(page: Page, dataset?: string): Promise<void> {
  if (!dataset) {
    await page.goto(url("/"));
    return;
  }
  await page.goto(url(`/?dataset=${dataset}`));
  await expect(page.locator("#data-h")).not.toContainText("Untitled workspace", { timeout: 15_000 });
}

export function url(pathWithQuery = "/"): string {
  const base = BASE_URL.replace(/\/+$/, "");
  const suffix = pathWithQuery.startsWith("/") ? pathWithQuery : `/${pathWithQuery}`;
  return `${base}${suffix}`;
}

export function attachErrorTrap(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
  });
  return errors;
}

export async function assertPageAlive(page: Page, errors: string[], context: string): Promise<void> {
  const bodyText = (await page.locator("body").innerText()).trim();
  expect(bodyText.length, `${context}: page should not be blank`).toBeGreaterThan(40);
  await expect(page.getByRole("heading", { level: 2 }).first(), `${context}: h2 visible`).toBeVisible();
  expect(errors, `${context}: console/page errors`).toEqual([]);
}

export async function openMenuProcedure(page: Page, menuName: string, itemName: string): Promise<void> {
  await page.getByRole("button", { name: menuName, exact: true }).click();
  await page.getByRole("menuitem", { name: itemName, exact: true }).click();
}

export async function setDisplayDigits(page: Page, setting: DecimalSetting): Promise<void> {
  if (setting === "default") return;
  const select = page.getByLabel("Display decimal places");
  await expect(select).toBeVisible();
  const value = setting === "Unrounded" ? "-1" : setting;
  const options = await select.locator("option").evaluateAll((els) =>
    els.map((el) => (el as HTMLOptionElement).value),
  );
  if (!options.includes(value)) {
    throw new Error(
      `Display decimal places is missing option ${value}; available options: ${options.join(", ") || "(none)"}`,
    );
  }
  await select.selectOption(value);
  await expect(select).toHaveValue(value);
}

export interface ProcedureCase {
  id: string;
  label: string;
  category: "describe" | "relationships" | "inference" | "probability";
  dataset?: string;
  expectedHeading: RegExp;
  hasTable: boolean;
  run: (page: Page) => Promise<void>;
  /** Key numeric values from goldens/goldens.json expected to appear in results */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  goldenValues: (g: any) => Array<{ label: string; value: number; isPValue?: boolean }>;
}

export const PROCEDURES: ProcedureCase[] = [
  {
    id: "summary-measures",
    label: "Summary Measures",
    category: "describe",
    dataset: "bmi-of-men",
    expectedHeading: /Summary Measures/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Describe", "Summary Measures");
      await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "mean", value: g.summary_measures.bmi_of_men_var1.mean },
      { label: "sd", value: g.summary_measures.bmi_of_men_var1.sd },
      { label: "median", value: g.summary_measures.bmi_of_men_var1.median },
      { label: "q1", value: g.summary_measures.bmi_of_men_var1.q1 },
      { label: "q3", value: g.summary_measures.bmi_of_men_var1.q3 },
    ],
  },
  {
    id: "correlation-regression",
    label: "Correlation & Linear Fit",
    category: "relationships",
    dataset: "bike-share-temperature-and-rentals",
    expectedHeading: /Correlation & Linear Fit/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Relationships", "Correlation & Linear Fit");
      const dialog = page.getByRole("dialog");
      const selects = dialog.locator("select");
      await selects.nth(0).selectOption("Temp");
      await selects.nth(1).selectOption("BikesRented");
      await dialog.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "r", value: g.correlation_regression.bike_share_temp_vs_rentals.r },
      { label: "slope", value: g.correlation_regression.bike_share_temp_vs_rentals.slope },
      { label: "intercept", value: g.correlation_regression.bike_share_temp_vs_rentals.intercept },
    ],
  },
  {
    id: "one-proportion",
    label: "One Proportion",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /One Proportion/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "One Proportion");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Number of successes").fill("60");
      await page.getByLabel("Number of observations").fill("100");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "z", value: g.one_proportion.summary_60_100_p0_05.z },
      { label: "p", value: g.one_proportion.summary_60_100_p0_05.p_two, isPValue: true },
    ],
  },
  {
    id: "two-proportions",
    label: "Two Proportions",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /Two Proportions/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Two Proportions");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Sample 1 successes").fill("40");
      await page.getByLabel("Sample 1 observations").fill("100");
      await page.getByLabel("Sample 2 successes").fill("30");
      await page.getByLabel("Sample 2 observations").fill("100");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "z", value: g.two_proportions.summary_40_100_vs_30_100.z },
      { label: "p", value: g.two_proportions.summary_40_100_vs_30_100.p_two, isPValue: true },
    ],
  },
  {
    id: "one-mean",
    label: "One Mean",
    category: "inference",
    dataset: "bmi-of-men",
    expectedHeading: /One Mean/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "One Mean");
      await page.getByLabel("Null value").fill("25");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "mean", value: g.one_mean.bmi_of_men_mu25.mean },
      { label: "t", value: g.one_mean.bmi_of_men_mu25.t },
      { label: "p", value: g.one_mean.bmi_of_men_mu25.p_two, isPValue: true },
    ],
  },
  {
    id: "two-means-welch",
    label: "Two Means (Welch)",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /Two Means/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Two Means");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Sample 1 size").fill("15");
      await page.getByLabel("Sample 1 mean").fill("7.9");
      await page.getByLabel("Sample 1 SD").fill("1.8");
      await page.getByLabel("Sample 2 size").fill("15");
      await page.getByLabel("Sample 2 mean").fill("8.4");
      await page.getByLabel("Sample 2 SD").fill("1.5");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "t", value: g.two_means.summary_welch.t },
      { label: "p", value: g.two_means.summary_welch.p_two, isPValue: true },
    ],
  },
  {
    id: "two-means-pooled",
    label: "Two Means (Pooled)",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /Two Means/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Two Means");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Sample 1 size").fill("15");
      await page.getByLabel("Sample 1 mean").fill("7.9");
      await page.getByLabel("Sample 1 SD").fill("1.8");
      await page.getByLabel("Sample 2 size").fill("15");
      await page.getByLabel("Sample 2 mean").fill("8.4");
      await page.getByLabel("Sample 2 SD").fill("1.5");
      await page.getByLabel("Use pooled variance").check();
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "t", value: g.two_means.summary_pooled.t },
      { label: "p", value: g.two_means.summary_pooled.p_two, isPValue: true },
    ],
  },
  {
    id: "paired-differences",
    label: "Paired Differences",
    category: "inference",
    dataset: "blood-pressure-first-and-third",
    expectedHeading: /Paired Differences/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Paired Differences");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "mean_diff", value: g.paired.blood_pressure_first_minus_third.mean_diff },
      { label: "t", value: g.paired.blood_pressure_first_minus_third.t },
      { label: "p", value: g.paired.blood_pressure_first_minus_third.p_two, isPValue: true },
    ],
  },
  {
    id: "chi-square-gof",
    label: "Chi-Square Goodness-of-Fit",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /Goodness-of-Fit/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Chi-Square Goodness-of-Fit");
      await page
        .getByLabel("Or enter observed counts, separated by commas")
        .fill("36, 40, 42, 41, 55, 79, 57");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "chi2", value: g.chi_square_gof.fatal_crashes_by_day_equal.chi_square },
      { label: "p", value: g.chi_square_gof.fatal_crashes_by_day_equal.p_value, isPValue: true },
    ],
  },
  {
    id: "chi-square-independence",
    label: "Chi-Square Independence",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /Independence/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "Chi-Square Independence");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page
        .getByLabel("Or enter counts as rows separated by semicolons")
        .fill("10, 20; 30, 40");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [
      { label: "chi2", value: g.chi_square_independence.summary_2x2_10_20_30_40.chi_square },
      { label: "p", value: g.chi_square_independence.summary_2x2_10_20_30_40.p_value, isPValue: true },
    ],
  },
  {
    id: "one-way-anova",
    label: "One-Way ANOVA",
    category: "inference",
    dataset: "weekday-sleep-hours",
    expectedHeading: /ANOVA/i,
    hasTable: true,
    run: async (page) => {
      await openMenuProcedure(page, "Inference", "One-Way ANOVA");
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Tukey HSD").check();
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: () => [], // Summary defaults are app-supplied; raw stacked oats verified in R goldens
  },
  {
    id: "calc-normal",
    label: "Normal Distribution",
    category: "probability",
    expectedHeading: /Normal Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "Normal Distribution");
      await page.getByLabel("x", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(X<=1)", value: g.calculators.normal.std_left_1 }],
  },
  {
    id: "calc-t",
    label: "t Distribution",
    category: "probability",
    expectedHeading: /t Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "t Distribution");
      await page.getByLabel("x", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(T<=1)", value: g.calculators.t.df10_left_1 }],
  },
  {
    id: "calc-chisq",
    label: "Chi-Square Distribution",
    category: "probability",
    expectedHeading: /Chi-Square Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "Chi-Square Distribution");
      await page.getByLabel("x", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(X<=1)", value: g.calculators.chi_square.df10_left_1 }],
  },
  {
    id: "calc-f",
    label: "F Distribution",
    category: "probability",
    expectedHeading: /F Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "F Distribution");
      await page.getByLabel("x", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(F<=1)", value: g.calculators.f.df10_20_left_1 }],
  },
  {
    id: "calc-binomial",
    label: "Binomial Distribution",
    category: "probability",
    expectedHeading: /Binomial Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "Binomial Distribution");
      await page.getByLabel("x", { exact: true }).fill("5");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(X<=5)", value: g.calculators.binomial.n10_p05_le_5 }],
  },
  {
    id: "calc-custom",
    label: "Custom Discrete Distribution",
    category: "probability",
    expectedHeading: /Custom Discrete Distribution/i,
    hasTable: false,
    run: async (page) => {
      await openMenuProcedure(page, "Probability", "Custom Discrete Distribution");
      await page.getByLabel("x", { exact: true }).fill("1");
      await page.getByRole("button", { name: "Compute" }).click();
    },
    goldenValues: (g) => [{ label: "P(X<=1)", value: g.calculators.custom_discrete.default_0_1_2.le_1 }],
  },
];
