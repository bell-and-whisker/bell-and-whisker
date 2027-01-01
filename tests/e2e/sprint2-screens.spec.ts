import { test, expect } from "@playwright/test";
import { assertChartA11y, expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

test("normal calculator, stem plot, hub, and presentation mode pass axe", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Normal Distribution" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Normal Distribution" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "Normal Distribution" })).toHaveCount(0);
  await expect(page.locator('svg.chart')).toBeVisible();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart desc")).toContainText(/Shaded area to the left of x = 1.*Normal.*0\.8413/);
  await expect(page.locator(".note")).toContainText("0.8413");
  await page.getByLabel("Display decimal places").selectOption("6");
  await expect(page.locator(".note")).toContainText("0.841345");
  await expect(page.locator("svg.chart desc")).toContainText(/0\.841345/);
  await page.getByLabel("Display decimal places").selectOption("4");
  await page.getByRole("button", { name: "View data table" }).click();
  await assertChartA11y(page);
  await expectNoAxeViolations(page, "normal calculator");

  await page.goto("/?dataset=weekday-sleep-hours&proc=stem&x=Sleep");
  await expect(page.getByRole("table", { name: /Stem-and-leaf/ })).toBeVisible();
  await expectNoAxeViolations(page, "stem and leaf");

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Simulations Hub" }).click();
  await expect(page.getByRole("link", { name: "Central Limit Theorem" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Law of Large Numbers" })).toBeVisible();
  await expect(page.getByText(/file not included/)).toHaveCount(0);
  await expectNoAxeViolations(page, "simulations hub");

  await page.goto("/?present=1");
  await expect(page.getByRole("button", { name: "Exit presentation mode" })).toBeVisible();
  await expectNoAxeViolations(page, "presentation mode");
});

test("probability and presentation reflow at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?present=1");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await page.getByRole("tab", { name: "Results" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Binomial Distribution" })).toBeVisible();
  await expectNoPageOverflow(page);
  await expectNoAxeViolations(page, "binomial 320");
});
