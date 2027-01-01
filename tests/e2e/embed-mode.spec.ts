import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("embed mode sets the frame title, hides header chrome, and fits at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?dataset=weekday-sleep-hours&embed=1");
  await expect(page).toHaveTitle(/Weekday Sleep Hours/);
  await expect(page.locator(".app-header .brand")).toBeHidden();
  await expect(page.getByRole("button", { name: "Presentation mode" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await expect(page.getByRole("grid", { name: /Weekday Sleep Hours data grid/ })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expectNoAxeViolations(page, "embed mode");
});
