import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("outlier demo moves one point and updates live readouts", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Outlier Demo" }).click();
  await expect(page.getByRole("heading", { name: "Outlier Demo" })).toBeVisible();
  await expect(page.getByRole("group", { name: /Dotplot/ })).toBeVisible();
  const before = await page.locator("svg.chart desc").textContent();
  await page.getByLabel("Outlier value, typed").fill("110");
  await expect(page.getByText(/The mean follows the outlier/)).toBeVisible();
  await expect(page.locator("svg.chart")).toContainText("Mean ");
  await expect(page.locator("svg.chart")).toContainText("Median ");
  expect(await page.locator("svg.chart desc").textContent()).not.toBe(before);
  await expect(page.locator("[aria-live=polite]").filter({ hasText: /Mean / })).toBeVisible({ timeout: 2000 });

  await page.getByLabel("Scatterplot").check();
  await expect(page.getByRole("group", { name: /Scatterplot/ })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Move the point horizontally" })).toBeVisible();
  await expect(page.getByRole("slider", { name: "Move the point vertically" })).toBeVisible();
  await expect(page.getByText(/\(x, y\) = \(12\.0,/)).toBeVisible();
  const equation = page.locator("p").filter({ hasText: /R² =/ });
  const beforeEquation = await equation.innerText();
  await page.getByLabel("Point y value, typed").fill("34");
  await expect(equation).not.toHaveText(beforeEquation);
  await page.getByLabel("Point x value, typed").fill("2");
  await expect(page.getByText(/\(x, y\) = \(2\.0, 34\.0\)/)).toBeVisible();
  await expectNoAxeViolations(page, "outlier demo");
});
