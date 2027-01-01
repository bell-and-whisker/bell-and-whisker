import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";

test("sample size calculator rounds the textbook mean and proportion results up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sample Size and Margin of Error" }).click();
  const dialog = page.getByRole("dialog", { name: "Sample Size and Margin of Error" });
  await dialog.getByLabel("Standard deviation, sigma or s").fill("1.3");
  await dialog.getByLabel("Margin of error").fill("0.2");
  await dialog.getByLabel("Confidence level").fill("0.99");
  await dialog.getByRole("button", { name: "Compute" }).click();
  await expect(dialog.getByRole("status")).toContainText("Required sample size = 281");
  await dialog.getByLabel("Estimate").selectOption("proportion");
  await dialog.getByLabel("Proportion, or 0.5 if unknown").fill("0.5");
  await dialog.getByLabel("Margin of error").fill("0.05");
  await dialog.getByLabel("Confidence level").fill("0.98");
  await dialog.getByRole("button", { name: "Compute" }).click();
  await expect(dialog.getByRole("status")).toContainText("Required sample size = 542");
  await expectNoAxeViolations(page, "sample size calculator");
});

test("Spanish sample size labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/");
  await page.getByRole("button", { name: "Inferencia", exact: true }).click();
  await page.getByRole("menuitem", { name: "Tamaño de muestra y margen de error" }).click();
  await expect(page.getByRole("dialog", { name: "Tamaño de muestra y margen de error" })).toBeVisible();
  await expectNoAxeViolations(page, "spanish sample size calculator");
});
