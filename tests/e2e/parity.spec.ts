import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("recode, residual plot, frequency percents, and graph export pass axe", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();

  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Transform & Generate" }).click();
  await page.getByLabel("Tool").selectOption("recode");
  await page.getByLabel("Column", { exact: true }).selectOption("Sleep");
  await page.getByLabel("New column name").fill("Sleep group");
  await page.getByLabel("Recode rules").fill("5=short; 8=typical");
  await page.getByRole("button", { name: "Apply" }).click();
  // Column titles sit outside the grid so a screen reader announces data row 1 as row 1.
  await expect(page.locator(".header-row .colhead", { hasText: /^Sleep group$/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "Sleep group, short", exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Frequency Table" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("columnheader", { name: "Percent" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy table as CSV" })).toBeVisible();
  await expectNoAxeViolations(page, "frequency percents");

  await page.goto("/?dataset=nhts-trips");
  await page.getByRole("button", { name: "Relationships", exact: true }).click();
  await page.getByRole("menuitem", { name: "Correlation & Linear Fit" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("group", { name: /Residual plot/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export SVG" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PNG 2x" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PNG 2x" }).first()).toHaveText("PNG 2x");
  await expect(page.getByRole("button", { name: "Export PNG 3x" }).first()).toHaveText("PNG 3x");
  await expectNoAxeViolations(page, "regression residual plot");
});

test("percentile box, frequency Other bucket, and histogram scales pass axe", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
  await page.getByLabel("Percentile from 0 to 100").fill("80");
  await page.getByRole("button", { name: "Show percentile" }).click();
  await expect(page.getByRole("status").filter({ hasText: /80 percentile of Sleep/ })).toBeVisible();
  await expectNoAxeViolations(page, "percentile box");

  await page.goto("/?dataset=fatal-crashes-by-day&proc=frequency&x=Day");
  await page.getByLabel("Other bucket").selectOption("top");
  await page.getByLabel("Number of categories to keep").fill("3");
  await expect(page.getByRole("cell", { name: "Other", exact: true })).toBeVisible();
  await expectNoAxeViolations(page, "frequency other bucket");

  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByLabel("Histogram scale").selectOption("relative");
  await expect(page.getByRole("group", { name: /Bars show relative frequency/ })).toBeVisible();
  await page.getByLabel("Histogram scale").selectOption("density");
  await expect(page.getByRole("group", { name: /Bars show density/ })).toBeVisible();
  await expectNoAxeViolations(page, "histogram scales");
});
