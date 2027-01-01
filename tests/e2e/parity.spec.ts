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
  await expect(page.getByRole("img", { name: /Residual plot/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export SVG" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Export PNG 2x" }).first()).toBeVisible();
  await expectNoAxeViolations(page, "regression residual plot");
});
