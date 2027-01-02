import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("course dataset modal styles the catalog link and shows a scroll cue", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Open Course Dataset" }).click();
  const dialog = page.getByRole("dialog", { name: "Open Course Dataset" });
  const link = dialog.getByRole("link", { name: "Dataset catalog" });
  await expect(link).toBeVisible();
  await expect(link).toHaveCSS("color", "rgb(29, 75, 122)");
  await expect(dialog.getByText("Scroll the list to see every dataset.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeVisible();
  await expectNoAxeViolations(page, "course dataset modal");
});

test("paired differences use subscript notation and binomial shows mean and SD", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Paired Differences" }).click();
  await expect(page.getByRole("dialog", { name: "Paired Differences" }).locator("sub").first()).toHaveText("d");
  await expect(page.getByRole("dialog", { name: "Paired Differences" }).locator("sub")).toHaveCount(2);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await expect(page.getByText(/Mean \(np\) =/)).toBeVisible();
  await expect(page.getByText(/Standard deviation \(√npq\) =/)).toBeVisible();
  await expect(page.locator("svg.chart line[x1='84'][x2='84']")).toHaveCount(0);
});
