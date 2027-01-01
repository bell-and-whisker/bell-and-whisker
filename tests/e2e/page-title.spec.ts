import { test, expect } from "@playwright/test";

test("tab title follows the data set, the result, and a cleared workspace", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Bell and Whisker");

  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(page).toHaveTitle("Intro Stats - Weekday Sleep Hours – Bell and Whisker");

  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
  await expect(page).toHaveTitle("Summary Measures results – Intro Stats - Weekday Sleep Hours – Bell and Whisker");

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("heading", { name: "One Mean" })).toBeVisible();
  await expect(page).toHaveTitle("One Mean results – Intro Stats - Weekday Sleep Hours – Bell and Whisker");

  await page.goto("/?dataset=bikeshare");
  await expect(page.getByRole("status")).toContainText("This dataset was replaced");
  await expect(page).toHaveTitle("Dataset replaced – Bell and Whisker");
});
