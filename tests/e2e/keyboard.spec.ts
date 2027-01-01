import { test, expect } from "@playwright/test";
import { LOCALES, UI, useLocale } from "./locale";

for (const locale of LOCALES) {
  test.describe(`keyboard (${locale})`, () => {
    test.beforeEach(async ({ page }) => {
      await useLocale(page, locale);
    });

    test("grid is operable with the keyboard only", async ({ page }) => {
      await page.goto("/?dataset=weekday-sleep-hours");
      const grid = page.getByRole("grid", { name: /data grid|Cuadrícula de datos/ });
      await expect(grid).toBeVisible();

      const first = grid.locator('[data-r="0"][data-c="0"]');
      await first.focus();
      await expect(first).toBeFocused();
      await expect(first).toHaveAttribute("aria-selected", "true");

      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      const second = grid.locator('[data-r="1"][data-c="0"]');
      await expect(second).toBeFocused();

      await page.keyboard.press("Enter");
      const editor = page.getByRole("textbox", { name: /Edit Sleep, row 2|Editar Sleep, fila 2/ });
      await expect(editor).toBeVisible();
      await editor.fill("7.5");
      await page.keyboard.press("Enter");
      await expect(grid.locator('[data-r="1"][data-c="0"]')).toHaveText("7.5");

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
      await page.getByRole("button", { name: UI.describe }).focus();
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menu", { name: UI.describe })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu", { name: UI.describe })).toHaveCount(0);
      await expect(page.getByRole("button", { name: UI.describe })).toBeFocused();
    });

    test("skip link and accessible names are present", async ({ page }) => {
      await page.goto("/");
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: UI.skip })).toBeFocused();
      await expect(page.getByRole("button", { name: UI.workspace })).toHaveAttribute("aria-haspopup", "true");
      await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", /\d+/);
    });
  });
}
