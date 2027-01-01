import { mkdirSync } from "node:fs";
import { test, expect } from "@playwright/test";

const graphs: Array<[string, string]> = [
  ["/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep", "histogram"],
  ["/?dataset=weekday-sleep-hours&proc=boxplot&x=Sleep", "boxplot"],
  ["/?dataset=weekday-sleep-hours&proc=dotplot&x=Sleep", "dotplot"],
  ["/?dataset=fatal-crashes-by-day&proc=bar&x=Day", "bar"],
  ["/?dataset=fatal-crashes-by-day&proc=pie&x=Day", "pie"],
  ["/?dataset=state-education-and-income&proc=scatter&x=Bachelors&y=Income", "scatter"],
  ["/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income", "regression"],
  ["/?dataset=weekday-sleep-hours&proc=qq&x=Sleep", "qq"],
  ["/?dataset=u-s-union-membership&proc=timeseries&x=UnionRatePct", "timeseries"],
];

test("forced colors keep graphs, focus, selection, and buttons visible", async ({ page }) => {
  mkdirSync("test-results/forced-colors", { recursive: true });
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();

  const cell = page.locator('[data-r="0"][data-c="0"]');
  await cell.focus();
  const cellStyle = await cell.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outline: s.outlineStyle, width: s.outlineWidth, background: s.backgroundColor };
  });
  expect(cellStyle.outline).not.toBe("none");
  expect(parseFloat(cellStyle.width)).toBeGreaterThanOrEqual(2);

  const describe = page.getByRole("button", { name: "Describe", exact: true });
  await describe.focus();
  const button = await describe.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outline: s.outlineStyle, border: s.borderTopStyle, borderWidth: s.borderTopWidth, color: s.color, background: s.backgroundColor };
  });
  expect(button.outline).not.toBe("none");
  expect(button.border).not.toBe("none");
  expect(parseFloat(button.borderWidth)).toBeGreaterThanOrEqual(2);
  expect(button.color).not.toBe(button.background);
  await page.screenshot({ path: "test-results/forced-colors/workspace.png", fullPage: true });

  for (const [url, name] of graphs) {
    await page.goto(url);
    const chart = page.locator('svg[role="img"]').first();
    await expect(chart).toBeVisible();
    const visibleMark = await chart.locator("[data-plot-mark], path, rect, circle, line").first().evaluate((el) => {
      const s = getComputedStyle(el);
      const stroke = s.stroke !== "none" && s.stroke !== "rgba(0, 0, 0, 0)";
      const fill = s.fill !== "none" && s.fill !== "rgba(0, 0, 0, 0)";
      return stroke || fill;
    });
    expect(visibleMark, name).toBe(true);
    await chart.screenshot({ path: `test-results/forced-colors/${name}.png` });
  }
});
