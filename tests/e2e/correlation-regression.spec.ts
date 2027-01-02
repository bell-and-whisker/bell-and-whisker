import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("Correlation and Linear Fit shows r and the fitted equation", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips");
  await page.getByRole("button", { name: "Relationships", exact: true }).click();
  await page.getByRole("menuitem", { name: "Correlation & Linear Fit" }).click();
  const dialog = page.getByRole("dialog", { name: "Correlation & Linear Fit" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("X variable").selectOption("DurationMin");
  await dialog.getByLabel("Y variable").selectOption("DistanceMi");
  await dialog.getByRole("button", { name: "Compute" }).click();

  const fit = page.getByRole("table", { name: /Correlation and linear fit/ });
  await expect(fit).toBeVisible();
  await expect(fit.getByRole("row", { name: /^r / })).toBeVisible();
  const r = await fit.getByRole("row", { name: /^r / }).locator("td").nth(1).innerText();
  expect(Number(r)).toBeGreaterThan(0.5);
  expect(Number(r)).toBeLessThan(1);

  await expect(page.locator("svg.chart text").filter({ hasText: /ŷ = .+x, r = / })).toBeVisible();
  await expect(page.locator("[data-fit-line]")).toHaveCount(1);
  await expect(page.getByRole("group", { name: /Residual plot/ })).toBeVisible();
  await expectNoAxeViolations(page, "correlation and linear fit");
});
