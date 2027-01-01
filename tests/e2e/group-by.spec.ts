import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

const COLS = "Hours:7,8,6,9,5,7,8,6|Score:70,80,65,90,60,72,84,68|Campus:North,North,South,South,North,South,North,South";

async function openProc(page: import("@playwright/test").Page, menu: string, item: string) {
  await page.goto(`/?cols=${encodeURIComponent(COLS)}`);
  await expect(page.getByRole("grid")).toBeVisible();
  await page.getByRole("button", { name: menu, exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test("grouped summary, side-by-side boxplots, and a grouped scatterplot", async ({ page }) => {
  await openProc(page, "Describe", "Summary Measures");
  await page.getByLabel("Column", { exact: true }).selectOption("Hours");
  await page.getByLabel("Group by (optional)").selectOption("Campus");
  await page.getByRole("button", { name: "Compute" }).click();
  const summary = page.getByRole("table", { name: /Summary measures for Hours by Campus/ });
  await expect(summary).toBeVisible();
  await expect(summary.getByRole("row", { name: /North/ })).toBeVisible();
  await expect(summary.getByRole("row", { name: /South/ })).toBeVisible();
  await expectNoAxeViolations(page, "grouped summary");

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Boxplot" }).click();
  await page.getByLabel("Column", { exact: true }).selectOption("Hours");
  await page.getByLabel("Group by (optional)").selectOption("Campus");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart desc")).toContainText("North, South");
  await expectNoAxeViolations(page, "grouped boxplot");

  await page.getByRole("button", { name: "Relationships", exact: true }).click();
  await page.getByRole("menuitem", { name: "Scatterplot" }).click();
  await page.getByLabel("X variable").selectOption("Hours");
  await page.getByLabel("Y variable").selectOption("Score");
  await page.getByLabel("Group by (optional)").selectOption("Campus");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart desc")).toContainText("Groups: North, South");
  await expect(page.getByRole("list", { name: "Legend for Campus" })).toContainText("North");
  await expect(page.locator("svg.chart circle[data-plot-mark='point']").first()).toBeVisible();
  await expect(page.locator("svg.chart rect[data-plot-mark='point']").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Campus =/ })).toHaveCount(0);
  await expectNoAxeViolations(page, "grouped scatterplot");
});
