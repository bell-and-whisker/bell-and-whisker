import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { LOCALES, UI, useLocale } from "./locale";

for (const locale of LOCALES) {
  test(`inference dialogs warn without blocking and show a conditions panel (${locale})`, async ({ page }) => {
    await useLocale(page, locale);
    await page.goto("/?dataset=weekday-sleep-hours");
    await page.getByRole("button", { name: UI.inference }).click();
    await page.getByRole("menuitem", { name: UI.oneMean }).click();
    const dialog = page.getByRole("dialog", { name: UI.oneMean });
    await expect(dialog.getByLabel(/I confirm the sample is random|Confirmo que la muestra es aleatoria/)).toBeVisible();
    await dialog.getByLabel(/With summary|Con resumen/).check();
    await dialog.getByLabel(/Sample size|Tamaño de muestra/).fill("15");
    await dialog.getByLabel(/Sample mean|Media muestral/).fill("7.9");
    await dialog.getByLabel(/Sample SD|Desviación estándar muestral/).fill("1.82");
    await dialog.getByLabel(/Null value|Valor nulo/).fill("7.9");
    await expect(dialog.getByRole("status")).toContainText(/same as your sample mean|mismo que la media/);
    await expect(dialog.getByLabel(/Null value|Valor nulo/)).toHaveAttribute("aria-describedby", "null-match-warn");
    await dialog.getByRole("button", { name: UI.compute }).click();
    await expect(page.getByRole("heading", { name: /Conditions|Condiciones/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Conditions|Condiciones/ }).locator("xpath=..").getByText(/same as your sample mean|mismo que la media/)).toBeVisible();
    await expect(page.getByRole("table", { name: /One Mean test|Prueba de una media/ })).toBeVisible();
    await expectNoAxeViolations(page, `one mean conditions ${locale}`);
  });
}
