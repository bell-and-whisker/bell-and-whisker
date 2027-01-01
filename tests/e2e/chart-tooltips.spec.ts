import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("chart marks show hover and keyboard tooltips", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  const bar = page.locator("svg.chart rect[data-plot-mark='bar']").first();
  await bar.hover();
  const tip = page.getByRole("tooltip");
  await expect(tip).toContainText("Class");
  await expect(tip).toContainText("count");
  await expect(tip).toContainText("%");
  await tip.hover();
  await expect(tip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);

  await bar.focus();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("svg.chart [data-tip]").nth(1)).toBeFocused();
  await expectNoAxeViolations(page, "histogram tooltips");

  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histogram" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  await expect(page.locator("svg.chart line[data-plot-mark='mean']")).toHaveAttribute("stroke", "var(--mean-mark)");
  await expect(page.locator("svg.chart line[data-plot-mark='median']")).toHaveAttribute("stroke", "var(--median-mark)");
});
