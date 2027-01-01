import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("normal calculator computes probability from x and x from probability", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Normal Distribution" }).click();
  await expect(page.getByLabel("Lookup")).toHaveCount(0);
  await page.getByLabel("x", { exact: true }).fill("1");
  await expect(page.getByRole("textbox", { name: "Probability" })).toHaveValue(/0\.8413/);
  await page.getByRole("textbox", { name: "Probability" }).fill("0.975");
  await expect(page.getByLabel("x", { exact: true })).toHaveValue(/1\.96/);
  await page.getByRole("tab", { name: "Between" }).click();
  await page.getByLabel("a", { exact: true }).fill("-1");
  await page.getByLabel("b", { exact: true }).fill("1");
  await expect(page.getByRole("textbox", { name: "Probability" })).toHaveValue(/0\.6827/);
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart")).toBeVisible();
});

test("custom discrete calculator computes probability from x and x from a defined probability", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Custom Discrete Distribution" }).click();
  await expect(page.getByLabel("Lookup")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Custom Discrete Distribution" })).toBeVisible();
  await expect(page.getByText(/Mean = 1\.1/)).toBeVisible();
  await expect(page.getByText(/Standard deviation = 0\.7/)).toBeVisible();
  await page.getByLabel("x", { exact: true }).fill("1");
  await expect(page.getByRole("textbox", { name: "Probability", exact: true })).toHaveValue(/0\.7000/);
  await page.getByRole("textbox", { name: "Probability", exact: true }).fill("0.2");
  await expect(page.getByLabel("x", { exact: true })).toHaveValue(/0\.0000/);
  await page.getByRole("textbox", { name: "Probability", exact: true }).fill("0.5");
  await expect(page.getByRole("status").filter({ hasText: /not defined/ })).toBeVisible();
  await page.getByRole("tab", { name: "Between" }).click();
  await page.getByLabel("a", { exact: true }).fill("0");
  await page.getByLabel("b", { exact: true }).fill("1");
  await expect(page.getByRole("textbox", { name: "Probability", exact: true })).toHaveValue(/0\.7000/);
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart")).toBeVisible();
  await expectNoAxeViolations(page, "custom discrete calculator");
});
