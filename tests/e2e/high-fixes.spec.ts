import { test, expect } from "@playwright/test";

test("binomial calculator offers equals, less-than, and greater-than", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  const inequality = page.getByLabel("Inequality");
  await expect(inequality.locator("option")).toHaveText(["=", "≤", "<", "≥", ">"]);
  await inequality.selectOption("equal");
  await page.getByLabel("x", { exact: true }).fill("5");
  await expect(page.getByRole("textbox", { name: "Probability", exact: true })).toHaveValue(/0\./);
});

test("confidence interval mode hides the hypothesis test", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Confidence interval").check();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: /confidence interval/ })).toBeVisible();
  await expect(page.getByText(/H₀:/)).toHaveCount(0);
  await expect(page.getByText(/We reject H₀|do not reject H₀/)).toHaveCount(0);
  await expect(page.getByRole("table", { name: "One Mean test" })).toHaveCount(0);
});

test("clearing probability computes forward from x", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await page.getByLabel("x", { exact: true }).fill("4");
  await page.getByRole("textbox", { name: "Probability", exact: true }).fill("");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText(/must be strictly between 0 and 1/)).toHaveCount(0);
  await expect(page.locator(".note.stat-math")).toContainText(/P\(X/);
});

test("grid paste keeps the first cell, persists, and undoes with Control+Z", async ({ page }) => {
  await page.goto("/");
  const cell = page.locator('[data-r="0"][data-c="0"]');
  await cell.click();
  await page.keyboard.type("123.45");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+Z");
  await expect(page.locator('[data-r="0"][data-c="0"]')).toHaveText("");
  await page.locator('[data-r="0"][data-c="0"]').click();
  await page.locator('[data-r="0"][data-c="0"] input').evaluate((input, text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, "10\t20\t30\n40\t50\t60");
  await expect(page.locator('[data-r="0"][data-c="0"]')).toHaveText("10");
  await expect(page.locator('[data-r="0"][data-c="1"]')).toHaveText("20");
  await expect(page.locator('[data-r="1"][data-c="2"]')).toHaveText("60");
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.locator('[data-r="0"][data-c="0"]')).toHaveText("10");
});
