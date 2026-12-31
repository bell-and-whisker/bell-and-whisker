import { test, expect } from "@playwright/test";
import { assertChartA11y, expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

test.describe("accessibility gate", () => {
  test("empty workspace has zero axe violations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main task menus" })).toBeVisible();
    await expectNoAxeViolations(page, "empty workspace");
  });

  test("each top menu opens with zero axe violations", async ({ page }) => {
    await page.goto("/");
    for (const name of ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"]) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("menu", { name })).toBeVisible();
      await expectNoAxeViolations(page, `menu ${name}`);
      await page.keyboard.press("Escape");
    }
  });

  test("loaded course dataset and graphs pass axe", async ({ page }) => {
    await page.goto("/?dataset=bikeshare");
    await expect(page.getByRole("grid")).toBeVisible();
    await expect(page.getByRole("status").or(page.locator(".live"))).toContainText(/Loaded|rows/i);
    await expectNoAxeViolations(page, "loaded bikeshare sample");

    await page.getByRole("button", { name: "Describe", exact: true }).click();
    await page.getByRole("menuitem", { name: "Histogram" }).click();
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.locator('svg[role="img"]')).toBeVisible();
    await assertChartA11y(page);
    await expectNoAxeViolations(page, "histogram");

    await page.getByRole("button", { name: "Describe", exact: true }).click();
    await page.getByRole("menuitem", { name: "Boxplot" }).click();
    await page.getByRole("button", { name: "Compute" }).click();
    await assertChartA11y(page);
    await expectNoAxeViolations(page, "boxplot");

    await page.goto("/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income");
    await expect(page.locator('svg[role="img"]')).toBeVisible();
    await assertChartA11y(page);
    await expectNoAxeViolations(page, "scatter regression");
  });

  test("procedure dialog error and valid states pass axe", async ({ page }) => {
    await page.goto("/?dataset=weekday-sleep-hours");
    await page.getByRole("button", { name: "Describe", exact: true }).click();
    await page.getByRole("menuitem", { name: "Summary Measures" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoAxeViolations(page, "summary dialog");
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("table", { name: /Summary measures/ })).toBeVisible();
    await expectNoAxeViolations(page, "summary result");
  });

  test("320 px viewport has zero axe violations and no page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/?dataset=capital-bikeshare-rides");
    await expect(page.getByRole("grid")).toBeVisible();
    await expectNoPageOverflow(page);
    await expectNoAxeViolations(page, "320px data");
    await page.getByRole("tab", { name: "Results" }).click();
    await expectNoPageOverflow(page);
    await expectNoAxeViolations(page, "320px results");
  });
});
