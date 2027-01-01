import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("inference and regression show plain-language interpretations", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("heading", { name: "Interpretation" })).toBeVisible();
  await expect(page.getByText(/We are 95% confident the mean Sleep/)).toBeVisible();
  await expect(page.getByText(/We (reject H₀|fail to reject H₀)/)).toBeVisible();
  await expect(page.getByText(/accept H/i)).toHaveCount(0);
  await expectNoAxeViolations(page, "one mean interpretation");

  await page.goto("/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income");
  await expect(page.getByRole("heading", { name: "Interpretation" })).toBeVisible();
  await expect(page.getByText(/We are 95% confident the slope of Income/)).toBeVisible();
  await expect(page.getByText(/sample correlation/)).toBeVisible();
  await page.getByLabel("Significance level α").fill("0.01");
  await expect(page.getByText(/At α = 0.01/)).toBeVisible();
  await expectNoAxeViolations(page, "regression interpretation");
});
