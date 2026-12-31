import { test, expect } from "@playwright/test";
import { expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

test("one-mean dialog and result pass axe and show a P-value", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await expect(page.getByRole("dialog", { name: "One Mean" })).toBeVisible();
  await expectNoAxeViolations(page, "one mean dialog");
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: "One Mean test" })).toBeVisible();
  await expect(page.getByRole("table", { name: /confidence interval/ })).toBeVisible();
  await expect(page.getByText(/H₀: μ = 8/)).toBeVisible();
  await expect(page.getByText("≠")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: /x-bar/ })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "s", exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "P-value" })).toBeVisible();
  await expect(page.getByText(/Conditions & Scope/)).toBeVisible();
  await expectNoAxeViolations(page, "one mean result");
});

test("inference result reflows at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await page.getByRole("tab", { name: "Results" }).click();
  await expect(page.getByRole("table", { name: "One Mean test" })).toBeVisible();
  await expectNoPageOverflow(page);
  await expectNoAxeViolations(page, "one mean 320");
});
