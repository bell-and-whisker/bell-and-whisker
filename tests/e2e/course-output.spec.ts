import { test, expect } from "@playwright/test";

test("summary and regression show course methods, separate fit values, and unrounded digits", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await expect(page.getByText(/sample SD uses n − 1/)).toBeVisible();
  await expect(page.getByText(/textbook locator method/)).toBeVisible();
  await page.getByLabel("Display decimal places").selectOption("-1");
  const mean = await page.getByRole("table", { name: /Summary measures for Sleep/ }).locator("tbody td").nth(1).innerText();
  expect(mean).not.toMatch(/,/);
  await expect(page.getByRole("button", { name: "Copy plain numbers" })).toBeVisible();

  await page.goto("/?dataset=nhts-trips&proc=regression&x=DistanceMi&y=DurationMin");
  await expect(page.getByRole("cell", { name: "r", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "R-squared", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Slope", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Intercept", exact: true })).toBeVisible();
  await expect(page.getByText(/least-squares linear fit/)).toBeVisible();
});
