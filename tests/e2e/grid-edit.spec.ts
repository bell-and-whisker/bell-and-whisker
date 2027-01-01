import { test, expect } from "@playwright/test";

test("a new column accepts typed values from the keyboard and the mouse", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Add Column" }).click();
  const added = page.locator('[data-r="0"][data-c="1"]');
  await expect(added).toBeVisible();
  await added.click();
  await page.keyboard.type("12");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-r="0"][data-c="1"]')).toHaveText("12");

  const next = page.locator('[data-r="1"][data-c="1"]');
  await next.click();
  const editor = page.getByRole("textbox", { name: /Edit Column 2, row 2/ });
  await expect(editor).toBeVisible();
  await editor.fill("8");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-r="1"][data-c="1"]')).toHaveText("8");
});

test("the Simulate menu stays inside the viewport", async ({ page }) => {
  for (const width of [1280, 640, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/");
    if (width < 960) await page.getByRole("tab", { name: "Analyze" }).click();
    await page.getByRole("button", { name: "Simulate", exact: true }).click();
    const menu = page.getByRole("menu", { name: "Simulate" });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    await page.keyboard.press("Escape");
  }
});
