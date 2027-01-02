import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("column headers rename inline and Resize changes the table", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  const header = page.locator(".header-row .colhead", { hasText: /^Sleep$/ });
  await header.dblclick();
  const input = page.getByRole("textbox", { name: "New name for Sleep" });
  await expect(input).toBeVisible();
  await input.fill("Hours");
  await input.press("Enter");
  await expect(page.locator(".header-row .colhead", { hasText: /^Hours$/ })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Renamed column to Hours");

  await page.locator(".header-row .colhead", { hasText: /^Hours$/ }).focus();
  await page.keyboard.press("F2");
  await page.getByRole("textbox", { name: "New name for Hours" }).fill("Sleep");
  await page.keyboard.press("Escape");
  await expect(page.locator(".header-row .colhead", { hasText: /^Hours$/ })).toBeVisible();

  await page.getByRole("button", { name: "Resize" }).click();
  const dialog = page.getByRole("dialog", { name: "Resize table" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("How many").fill("2");
  await dialog.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".meta-line").filter({ hasText: "17 rows" })).toBeVisible();
  await expectNoAxeViolations(page, "rename and resize");
});
