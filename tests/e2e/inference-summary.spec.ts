import { test, expect } from "@playwright/test";

const cases: Array<{ menu: string; fill: (page: import("@playwright/test").Page) => Promise<void> }> = [
  {
    menu: "One Proportion",
    fill: async (page) => {
      await page.getByLabel("Number of successes").fill("108");
      await page.getByLabel("Number of observations").fill("150");
      await page.getByLabel("Null proportion p0").fill("0.8");
    },
  },
  {
    menu: "Two Proportions",
    fill: async (page) => {
      await page.getByLabel("Sample 1 successes").fill("40");
      await page.getByLabel("Sample 1 observations").fill("100");
      await page.getByLabel("Sample 2 successes").fill("30");
      await page.getByLabel("Sample 2 observations").fill("100");
    },
  },
  {
    menu: "One Mean",
    fill: async (page) => {
      await page.getByLabel("Sample size").fill("15");
      await page.getByLabel("Sample mean").fill("7.9");
      await page.getByLabel("Sample SD").fill("1.82");
      await page.getByLabel("Null value").fill("8");
    },
  },
  {
    menu: "Two Means",
    fill: async (page) => {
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
    fill: async (page) => {
      await page.getByLabel("Number of pairs").fill("12");
      await page.getByLabel("Mean difference").fill("1.2");
      await page.getByLabel("SD of differences").fill("0.8");
      await page.getByLabel("Null value").fill("0");
    },
  },
];

for (const item of cases) {
  test(`${item.menu} with summary uses separate fields`, async ({ page }) => {
    await page.goto("/?dataset=weekday-sleep-hours");
    await page.getByRole("button", { name: "Inference", exact: true }).click();
    await page.getByRole("menuitem", { name: item.menu }).click();
    await page.getByRole("radio", { name: "With summary" }).check();
    await expect(page.getByLabel("Summary values")).toHaveCount(0);
    await item.fill(page);
    await expect(page.getByText(/H₀:/)).toBeVisible();
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "P-value" })).toBeVisible();
  });
}

test("Edit reopens the inference dialog with the previous settings", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("button", { name: "Compute" }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByRole("dialog", { name: "One Mean" })).toBeVisible();
  await expect(page.getByLabel("Null value")).toHaveValue("8");
  await page.getByLabel("Null value").fill("7");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText(/H₀: μ = 7/)).toBeVisible();
});
