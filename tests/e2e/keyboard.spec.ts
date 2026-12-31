import { test, expect } from "@playwright/test";

test("grid is operable with the keyboard only", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  const grid = page.getByRole("grid", { name: /data grid/ });
  await expect(grid).toBeVisible();

  const first = grid.locator('[data-r="0"][data-c="0"]');
  await first.focus();
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("ArrowRight");
  // Sleep is a single column, so ArrowRight stays put or moves if more columns exist.
  await page.keyboard.press("ArrowDown");
  const second = grid.locator('[data-r="1"][data-c="0"]');
  await expect(second).toBeFocused();

  await page.keyboard.press("Enter");
  const editor = page.getByRole("textbox", { name: /Edit Sleep, row 2/ });
  await expect(editor).toBeVisible();
  await editor.fill("7.5");
  await page.keyboard.press("Enter");
  await expect(grid.locator('[data-r="1"][data-c="0"]')).toHaveText("7.5");

  // Tab walks cells and rows, then leaves the grid instead of trapping focus.
  for (let i = 0; i < 40; i++) {
    const inGrid = await page.evaluate(() => !!document.activeElement?.closest('[role="grid"]'));
    if (!inGrid) break;
    await page.keyboard.press("Tab");
  }
  const stillInGrid = await page.evaluate(() => !!document.activeElement?.closest('[role="grid"]'));
  expect(stillInGrid).toBe(false);
});

test("menus open and close from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Describe", exact: true }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menu", { name: "Describe" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu", { name: "Describe" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeFocused();
});

test("skip link and accessible names are present", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Workspace", exact: true })).toHaveAttribute("aria-haspopup", "true");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", /\d+/);
});
