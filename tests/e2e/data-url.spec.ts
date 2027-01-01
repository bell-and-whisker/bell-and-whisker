import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("permanent data IDs, the catalog, and versioned inline tables open", async ({ page }) => {
  await page.goto("/?data=weekday-sleep-hours");
  await expect(page.getByRole("heading", { name: /Weekday Sleep Hours/ })).toBeVisible();
  await expect(page.getByRole("grid", { name: /Weekday Sleep Hours data grid/ })).toBeVisible();

  await page.goto("/?catalog=1");
  await expect(page.getByRole("heading", { name: "Dataset catalog" })).toBeVisible();
  await expect(page.getByRole("link", { name: "lab-monthly-co2-mauna-loa" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Year, Month, Label, CO2" })).toBeVisible();
  await expectNoAxeViolations(page, "dataset catalog");

  await page.goto("/?data=v1.cols.Hours:1,2,3|Score:65,70,78");
  await expect(page.getByRole("grid", { name: /Inline data data grid/ })).toBeVisible();
  await expect(page.locator(".colhead", { hasText: "Hours" })).toBeVisible();
  await expect(page.locator(".colhead", { hasText: "Score" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "70" })).toBeVisible();

  await page.goto("/?data=v1.counts.Hand:Left,Right|Count:40,12");
  await expect(page.locator(".colhead", { hasText: "Hand" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "40" })).toBeVisible();
});
