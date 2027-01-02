import { test, expect } from "@playwright/test";

test("Workspace menu is grouped and one-proportion rejects a fractional success count", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await expect(page.getByRole("group", { name: "Files" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Spanish mode" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Proportion" }).click();
  await page.getByLabel("With summary").check();
  await page.getByLabel("Number of successes").fill("4.5");
  await page.getByLabel("Number of observations").fill("10");
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("alert")).toContainText(/whole numbers/);
});

test("unchecked random-sample box adds a caution and mobile theme stays labeled", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText(/did not confirm that the sample is random/)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Theme: Office" })).toBeVisible();
  await expect(page.getByText("Theme: Office")).toBeVisible();
});
