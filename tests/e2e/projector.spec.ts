import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("projector mode enlarges type, hides results with R, and passes axe", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep&projector=1");
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  const size = await page.evaluate(() => getComputedStyle(document.body).fontSize);
  expect(Number.parseFloat(size)).toBeGreaterThan(24);
  await page.keyboard.press("r");
  await expect(page.getByRole("status")).toContainText("Results hidden, press R to reveal");
  await expect(page.getByText("Results hidden, press R to reveal.")).toBeVisible();
  await expect(page.locator("svg.chart")).toBeHidden();
  await page.keyboard.press("r");
  await expect(page.getByRole("status")).toContainText("Results revealed");
  await expect(page.locator("svg.chart")).toBeVisible();
  await expectNoAxeViolations(page, "projector mode");

  await page.emulateMedia({ forcedColors: "active" });
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  await expectNoAxeViolations(page, "projector forced colors");
});
