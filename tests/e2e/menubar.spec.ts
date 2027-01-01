import { test, expect } from "@playwright/test";

test("menus close on outside click, Escape, and after choosing an item", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await expect(page.getByRole("menu", { name: "Simulate" })).toBeVisible();
  await page.locator("h1").click();
  await expect(page.getByRole("menu", { name: "Simulate" })).toHaveCount(0);

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu", { name: "Describe" })).toHaveCount(0);

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await expect(page.getByRole("menu", { name: "Describe" })).toHaveCount(0);
});

test("hovering another top-level menu switches the open menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await expect(page.getByRole("menu", { name: "Workspace" })).toBeVisible();
  await page.getByRole("button", { name: "Describe", exact: true }).hover();
  await expect(page.getByRole("menu", { name: "Describe" })).toBeVisible();
  await expect(page.getByRole("menu", { name: "Workspace" })).toHaveCount(0);
});

test("a pointer-opened menu closes after the pointer leaves, and a keyboard menu stays while focused", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await expect(page.getByRole("menu", { name: "Simulate" })).toBeVisible();
  await page.mouse.move(10, 400);
  await expect(page.getByRole("menu", { name: "Simulate" })).toHaveCount(0, { timeout: 1500 });

  await page.getByRole("button", { name: "Describe", exact: true }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Summary Measures" })).toBeFocused();
  await page.mouse.move(10, 400);
  await page.waitForTimeout(600);
  await expect(page.getByRole("menu", { name: "Describe" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu", { name: "Describe" })).toHaveCount(0);
});
