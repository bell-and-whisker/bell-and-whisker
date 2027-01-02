import { test, expect, type Page } from "@playwright/test";

const inferenceCases: Array<{ menu: string; run: (page: Page) => Promise<void> }> = [
  {
    menu: "One Proportion",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Number of successes").fill("60");
      await page.getByLabel("Number of observations").fill("100");
    },
  },
  {
    menu: "Two Proportions",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Sample 1 successes").fill("40");
      await page.getByLabel("Sample 1 observations").fill("100");
      await page.getByLabel("Sample 2 successes").fill("30");
      await page.getByLabel("Sample 2 observations").fill("100");
    },
  },
  {
    menu: "One Mean",
    run: async (page) => {
      await page.getByLabel("Null value").fill("8");
    },
  },
  {
    menu: "Two Means",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Sample 1 size").fill("15");
      await page.getByLabel("Sample 1 mean").fill("7.9");
      await page.getByLabel("Sample 1 SD").fill("1.8");
      await page.getByLabel("Sample 2 size").fill("15");
      await page.getByLabel("Sample 2 mean").fill("8.4");
      await page.getByLabel("Sample 2 SD").fill("1.5");
    },
  },
  {
    menu: "Paired Differences",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Number of pairs").fill("12");
      await page.getByLabel("Mean difference").fill("1.2");
      await page.getByLabel("SD of differences").fill("0.8");
    },
  },
  {
    menu: "Chi-Square Goodness-of-Fit",
    run: async (page) => {
      await page.getByLabel("Or enter observed counts, separated by commas").fill("10, 20, 30");
    },
  },
  {
    menu: "Chi-Square Independence",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
      await page.getByLabel("Or enter counts as rows separated by semicolons").fill("10, 20; 30, 40");
    },
  },
  {
    menu: "One-Way ANOVA",
    run: async (page) => {
      await page.getByRole("radio", { name: "With summary" }).check();
    },
  },
];

const calculators = [
  "Normal Distribution",
  "Binomial Distribution",
  "t Distribution",
  "Chi-Square Distribution",
  "F Distribution",
  "Custom Discrete Distribution",
];

async function collectPageErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function expectAppAlive(page: Page, errors: string[]) {
  await expect(page.locator("body")).not.toHaveText("");
  await expect(page.getByRole("heading", { level: 2, name: /.+/ }).first()).toBeVisible();
  const text = (await page.locator("body").innerText()).trim();
  expect(text.length).toBeGreaterThan(40);
  expect(errors, errors.join("\n")).toEqual([]);
}

test("Unrounded keeps every inference procedure and calculator on screen", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await collectPageErrors(page);

  for (const item of inferenceCases) {
    await page.goto("/?dataset=weekday-sleep-hours");
    await page.getByRole("button", { name: "Inference", exact: true }).click();
    await page.getByRole("menuitem", { name: item.menu }).click();
    await item.run(page);
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByLabel("Display decimal places")).toBeVisible();
    await page.getByLabel("Display decimal places").selectOption("-1");
    await expect(page.getByLabel("Display decimal places")).toHaveValue("-1");
    await expectAppAlive(page, errors);
  }

  for (const name of calculators) {
    await page.goto("/");
    await page.getByRole("button", { name: "Probability", exact: true }).click();
    await page.getByRole("menuitem", { name }).click();
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByLabel("Display decimal places")).toBeVisible();
    await page.getByLabel("Display decimal places").selectOption("-1");
    await expect(page.getByLabel("Display decimal places")).toHaveValue("-1");
    await expect(page.locator("svg.chart")).toBeVisible();
    await expectAppAlive(page, errors);
  }
});
