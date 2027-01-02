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

      await page.keyboard.press("ArrowUp");
      const header = page.locator('.header-row .colhead[data-hc="0"]');
      await expect(header).toBeFocused();
      await page.keyboard.press("F2");
      const rename = page.getByRole("textbox", { name: /New name for Sleep|Nombre nuevo para Sleep/ });
      await expect(rename).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(header).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(first).toBeFocused();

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

      await expect(grid.locator('[data-r="2"][data-c="0"]')).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(grid.locator('[data-r="3"][data-c="0"]')).toBeFocused();
      await page.keyboard.press("F2");
      const again = page.getByRole("textbox", { name: /Edit Sleep, row 4|Editar Sleep, fila 4/ });
      await expect(again).toBeVisible();
      await again.fill("6");
      await page.keyboard.press("Escape");
      await expect(grid.locator('[data-r="3"][data-c="0"]')).toBeFocused();
      await expect(grid.locator('[data-r="3"][data-c="0"]')).not.toHaveText("6");
      await expect(page.locator(".meta-line")).toContainText(
        locale === "es"
          ? "Las flechas y Tab mueven entre celdas y encabezados de columna. Intro o F2 cambia el nombre de un encabezado enfocado o edita una celda. Escape cancela una edición o un cambio de nombre. Para salir de la cuadrícula, pulse Escape y luego Tab."
          : "Arrow keys and Tab move between cells and column headers. Enter or F2 renames a focused header or edits a cell. Escape cancels an edit or a rename. To leave the grid, press Escape, then Tab.",
      );
      await page.keyboard.press("Escape");
      await expect(grid).toBeFocused();
      await page.keyboard.press("Tab");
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
