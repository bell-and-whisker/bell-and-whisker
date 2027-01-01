import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("histogram ticks, strokes, and mean/median caps stay legible and theme-aware", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();

  const tick = page.locator("svg.chart text[data-tick]").first();
  await expect(tick).toHaveAttribute("font-size", "13");
  const titles = page.locator("svg.chart text[font-size='14']");
  await expect(titles.first()).toBeVisible();

  const axisWidth = await page.locator("svg.chart").evaluate((svg) => {
    const axisLine = [...svg.querySelectorAll("line")].find((line) => line.getAttribute("stroke") === "var(--chart-axis)");
    return axisLine?.getAttribute("stroke-width");
  });
  expect(Number(axisWidth)).toBeGreaterThanOrEqual(2.25);

  await expect(page.locator("svg.chart polygon[data-plot-mark='mean-cap']")).toHaveCount(1);
  await expect(page.locator("svg.chart circle[data-plot-mark='median-cap']")).toHaveCount(1);
  await expect(page.locator("svg.chart line[data-plot-mark='median']")).toHaveAttribute("stroke-dasharray", "6 4");
  await expect(page.locator("svg.chart rect[data-plot-mark='bar']").first()).toHaveAttribute("fill", "var(--chart-1)");

  const officeFill = await page.locator("svg.chart rect[data-plot-mark='bar']").first().evaluate((el) => getComputedStyle(el).fill);
  await page.evaluate(() => { document.documentElement.dataset.theme = "club"; });
  const clubFill = await page.locator("svg.chart rect[data-plot-mark='bar']").first().evaluate((el) => getComputedStyle(el).fill);
  const clubBg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--chart-bg").trim());
  expect(clubFill).not.toBe(officeFill);
  expect(clubBg.toLowerCase()).toBe("#111622");

  await expectNoAxeViolations(page, "club chart tokens");
});
