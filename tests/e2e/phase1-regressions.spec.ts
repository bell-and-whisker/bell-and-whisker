import { test, expect } from "@playwright/test";

test("procedure dialog is modal, traps focus, closes on Escape, and returns focus", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  const trigger = page.getByRole("button", { name: "Describe", exact: true });
  await trigger.click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  const dialog = page.getByRole("dialog", { name: "Summary Measures" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(page.locator("#root")).toHaveAttribute("inert", "");
  const inside = await page.evaluate(() => !!document.activeElement?.closest("dialog"));
  expect(inside).toBe(true);

  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    const stillInside = await page.evaluate(() => !!document.activeElement?.closest("dialog"));
    expect(stillInside).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("menu items support arrow keys, Home, End, and Escape", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Describe", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const menu = page.getByRole("menu", { name: "Describe" });
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Summary Measures" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Frequency Table" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Normal Probability Plot" })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(page.getByRole("menuitem", { name: "Summary Measures" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Normal Probability Plot" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("pie slices and legend swatches use distinct patterns", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips&proc=pie&x=TripPurpose");
  const slices = page.locator('[data-plot-mark="slice"]');
  await expect(slices.first()).toBeVisible();
  const patterns = await slices.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-pattern")));
  expect(patterns.length).toBeGreaterThan(1);
  expect(new Set(patterns).size).toBe(patterns.length);
  const swatches = page.locator("[data-legend-swatch]");
  const legend = await swatches.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-legend-swatch")));
  expect(legend).toEqual(patterns);
  const patterned = await page.locator('svg[role="img"] path[fill^="url(#"]').count();
  expect(patterned).toBeGreaterThanOrEqual(patterns.length);
});

test("comfortable grid rows give the cell editor a 44 px target", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  const toggle = page.getByRole("button", { name: /comfortable rows|compact rows/ });
  await expect(toggle).toBeVisible();
  if (await page.getByRole("button", { name: "Use comfortable rows" }).count()) {
    await page.getByRole("button", { name: "Use comfortable rows" }).click();
  }
  const cell = page.locator('[data-r="0"][data-c="0"]');
  await cell.focus();
  await page.keyboard.press("Enter");
  const editor = page.getByRole("textbox", { name: /Edit Sleep, row 1/ });
  await expect(editor).toBeVisible();
  const box = await editor.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
});
