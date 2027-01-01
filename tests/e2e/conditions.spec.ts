import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("inference dialogs warn without blocking and show a conditions panel", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  const dialog = page.getByRole("dialog", { name: "One Mean" });
  await expect(dialog.getByLabel("I confirm the sample is random or the treatments were randomly assigned")).toBeVisible();
  await dialog.getByLabel("With summary").check();
  await dialog.getByLabel("Summary values").fill("15, 7.9, 1.82");
  await dialog.getByLabel("Null value").fill("7.9");
  await expect(dialog.getByRole("status")).toContainText("same as your sample mean");
  await expect(dialog.getByLabel("Null value")).toHaveAttribute("aria-describedby", "null-match-warn");
  await dialog.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("heading", { name: "Conditions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conditions" }).locator("xpath=..").getByText(/same as your sample mean/)).toBeVisible();
  await expect(page.getByRole("table", { name: "One Mean test" })).toBeVisible();
  await expectNoAxeViolations(page, "one mean conditions");
});
