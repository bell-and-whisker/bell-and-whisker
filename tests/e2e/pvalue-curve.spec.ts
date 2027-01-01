import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("hypothesis tests show a shaded P-value curve that can be turned off", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("group", { name: "P-value curve" })).toBeVisible();
  await expect(page.getByLabel("Show P-value curve")).toBeChecked();
  await expect(page.locator("svg.chart desc")).toContainText("P-value");
  await expect(page.locator("svg.chart desc")).toContainText("shaded");
  await expect(page.locator("svg.chart")).toContainText("P =");
  const shadeGap = await page.locator("svg.chart").evaluate((svg) => {
    const stat = Number(svg.querySelector("[data-statistic-x]")?.getAttribute("data-statistic-x"));
    const bounds = [...svg.querySelectorAll("[data-shade-boundary]")].map((node) => Number(node.getAttribute("data-shade-boundary")));
    return Math.min(...bounds.map((bound) => Math.abs(bound - stat)));
  });
  expect(shadeGap).toBeLessThan(0.6);
  await expectNoAxeViolations(page, "one mean P-value curve");

  await page.getByLabel("Show P-value curve").uncheck();
  await expect(page.locator("svg.chart")).toHaveCount(0);

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Chi-Square Goodness-of-Fit" }).click();
  await page.getByLabel("Or enter observed counts, separated by commas").fill("10, 20, 30");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart desc")).toContainText("Chi-square curve");
  await expect(page.locator("svg.chart desc")).toContainText("right tail");
  await expectNoAxeViolations(page, "chi-square P-value curve");

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One-Way ANOVA" }).click();
  await page.getByLabel("With summary").check();
  await page.getByLabel("Group 1 size").fill("8");
  await page.getByLabel("Group 1 mean").fill("10");
  await page.getByLabel("Group 1 SD").fill("2");
  await page.getByLabel("Group 2 size").fill("8");
  await page.getByLabel("Group 2 mean").fill("14");
  await page.getByLabel("Group 2 SD").fill("2");
  await page.getByLabel("Group 3 size").fill("8");
  await page.getByLabel("Group 3 mean").fill("18");
  await page.getByLabel("Group 3 SD").fill("2");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart desc")).toContainText("F curve");
  await expect(page.locator("svg.chart desc")).toContainText("right tail");
  await expectNoAxeViolations(page, "ANOVA P-value curve");
});
