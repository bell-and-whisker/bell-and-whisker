import { test, expect } from "@playwright/test";

test("import controls stay in the Workspace menu and charts offer copy alt text", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Import CSV", exact: true })).toHaveCount(0);
  await expect(page.getByText("Drop a CSV or Canvas survey file on the grid.")).toBeVisible();
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Import CSV" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Import Canvas survey results" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Comfortable rows" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByText("Drop a CSV or Canvas survey file on the grid.")).toHaveCount(0);
  await page.getByRole("button", { name: "Quick summary" }).click();
  await expect(page.getByRole("button", { name: "Copy alt text" })).toBeVisible();
  await expect(page.getByLabel("Suggested alt text")).toHaveCount(0);
  await expect(page.locator("svg.chart desc")).not.toHaveText("");
});
