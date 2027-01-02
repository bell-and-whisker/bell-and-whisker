import { mkdirSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

const SIZES = [
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
] as const;
const THEMES = ["office", "club"] as const;

test("old projector and presentation links open the normal view", async ({ page }) => {
  for (const flag of ["projector=1", "present=1"]) {
    await page.goto(`/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep&${flag}`);
    await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
    await expect(page.locator("svg.chart")).toBeVisible();
    await expect(page.getByRole("button", { name: "Presentation mode" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Exit presentation mode" })).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveClass(/projector|present/);
    const size = await page.evaluate(() => Number.parseFloat(getComputedStyle(document.body).fontSize));
    expect(size).toBeLessThan(20);
    await page.keyboard.press("r");
    await expect(page.locator("svg.chart")).toBeVisible();
  }
});

for (const size of SIZES) {
  for (const theme of THEMES) {
    test(`normal view stays readable at ${size.width}x${size.height} in ${theme}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.addInitScript((value) => localStorage.setItem("bw-theme", value), theme);
      await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Presentation mode" })).toHaveCount(0);
      await expectNoAxeViolations(page, `${theme} ${size.width}x${size.height}`);

      await page.getByRole("button", { name: "Show data table" }).click();
      const measured = await measureLegibility(page);
      expect(measured.bodyPx, "body text").toBeGreaterThanOrEqual(16);
      expect(measured.tablePx, "table text").toBeGreaterThanOrEqual(13);
      expect(measured.tickPx, "chart tick labels").toBeGreaterThanOrEqual(13);
      expect(measured.axisPx, "chart axis titles").toBeGreaterThanOrEqual(14);
      expect(measured.bodyContrast, "body text contrast").toBeGreaterThanOrEqual(4.5);
      expect(measured.tickContrast, "tick label contrast").toBeGreaterThanOrEqual(4.5);

      mkdirSync("/opt/cursor/artifacts", { recursive: true });
      await page.screenshot({
        path: `/opt/cursor/artifacts/after-${theme}-${size.width}x${size.height}.png`,
        fullPage: false,
      });
    });
  }
}

async function measureLegibility(page: Page) {
  return page.evaluate(() => {
    const px = (selector: string) => {
      const node = document.querySelector(selector);
      if (!node) return 0;
      return Number.parseFloat(getComputedStyle(node).fontSize);
    };
    const rgb = (value: string) => {
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
    };
    const lum = (channels: number[]) => {
      const lin = channels.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    };
    const contrast = (fg: string, bg: string) => {
      const a = lum(rgb(fg));
      const b = lum(rgb(bg));
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const body = getComputedStyle(document.body);
    const tick = document.querySelector("svg.chart text[data-tick]");
    const axis = document.querySelector("svg.chart text[font-size='14']");
    const tickFill = tick ? getComputedStyle(tick).fill : "rgb(0,0,0)";
    const chartBg = getComputedStyle(document.querySelector("svg.chart") ?? document.body).backgroundColor;
    const card = getComputedStyle(document.querySelector(".pane-results") ?? document.body).backgroundColor;
    return {
      bodyPx: Number.parseFloat(body.fontSize),
      tablePx: px("table"),
      tickPx: tick ? Number.parseFloat(getComputedStyle(tick).fontSize) : 0,
      axisPx: axis ? Number.parseFloat(getComputedStyle(axis).fontSize) : 0,
      bodyContrast: contrast(body.color, body.backgroundColor),
      tickContrast: contrast(tickFill, chartBg === "rgba(0, 0, 0, 0)" ? card : chartBg),
    };
  });
}
