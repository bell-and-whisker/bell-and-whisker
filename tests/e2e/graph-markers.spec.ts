import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("histogram and dotplot markers stay off by default and can mark mean and median", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histogram" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByLabel("Mark mean")).not.toBeChecked();
  await expect(page.getByLabel("Mark median")).not.toBeChecked();
  await expect(page.locator("svg.chart")).not.toContainText("Mean ");
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  await expect(page.locator("svg.chart")).toContainText("Mean ");
  await expect(page.locator("svg.chart")).toContainText("Median ");
  await expect(page.locator("svg.chart line[data-plot-mark='mean']")).not.toHaveAttribute("stroke-dasharray", /.+/);
  await expect(page.locator("svg.chart line[data-plot-mark='median']")).toHaveAttribute("stroke-dasharray", "6 4");
  await expect(page.locator("svg.chart desc")).toContainText(/mean/i);
  await expect(page.locator("svg.chart desc")).toContainText(/median/i);
  await expect(page.locator("svg.chart desc").first()).toContainText(/mean/i);
  await expectNoAxeViolations(page, "histogram markers");

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Dotplot" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  await expect(page.locator("svg.chart")).toContainText("Median ");
  await expectNoAxeViolations(page, "dotplot markers");
});
