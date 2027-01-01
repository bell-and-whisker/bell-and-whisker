import { test, expect } from "@playwright/test";
import { assertChartA11y, expectNoAxeViolations, expectNoPageOverflow } from "./helpers";
import { LOCALES, UI, useLocale } from "./locale";

for (const locale of LOCALES) {
  test.describe(`accessibility gate (${locale})`, () => {
    test.beforeEach(async ({ page }) => {
      await useLocale(page, locale);
    });

    test("empty workspace has zero axe violations", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();
      await expect(page.locator("header img.brand-mark")).toHaveAttribute("alt", "");
      await expect(page.locator("header img.brand-mark")).toHaveAttribute("aria-hidden", "true");
      await expect(page.locator("header").getByRole("img")).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: UI.menus })).toBeVisible();
      await expectNoAxeViolations(page, `empty workspace ${locale}`);
    });

    test("each top menu opens with zero axe violations", async ({ page }) => {
      await page.goto("/");
      const menus = locale === "es"
        ? ["Espacio de trabajo", "Describir", "Relaciones", "Inferencia", "Probabilidad", "Simular"]
        : ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"];
      for (const name of menus) {
        await page.getByRole("button", { name, exact: true }).click();
        await expect(page.getByRole("menu", { name })).toBeVisible();
        await expectNoAxeViolations(page, `menu ${name} ${locale}`);
        await page.keyboard.press("Escape");
      }
    });

    test("loaded course dataset and graphs pass axe", async ({ page }) => {
      await page.goto("/?dataset=nhts-trips");
      await expect(page.getByRole("grid")).toBeVisible();
      await expect(page.locator(".live")).toContainText(/Loaded|rows|Carg|filas/i);
      await expectNoAxeViolations(page, `loaded nhts sample ${locale}`);

      await page.getByRole("button", { name: UI.describe }).click();
      await page.getByRole("menuitem", { name: UI.histogram }).click();
      await page.getByRole("button", { name: UI.compute }).click();
      await expect(page.locator('svg[role="img"]')).toBeVisible();
      await assertChartA11y(page);
      await expectNoAxeViolations(page, `histogram ${locale}`);

      await page.getByRole("button", { name: UI.describe }).click();
      await page.getByRole("menuitem", { name: UI.boxplot }).click();
      await page.getByRole("button", { name: UI.compute }).click();
      await assertChartA11y(page);
      await expectNoAxeViolations(page, `boxplot ${locale}`);

      await page.goto("/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income");
      await expect(page.getByRole("img", { name: /Scatterplot of|Diagrama de dispersión de/ })).toBeVisible();
      await expect(page.getByRole("img", { name: /Residual plot|Gráfico de residuales|residu/i })).toBeVisible();
      await assertChartA11y(page);
      await expectNoAxeViolations(page, `scatter regression ${locale}`);
    });

    test("procedure dialog error and valid states pass axe", async ({ page }) => {
      await page.goto("/?dataset=weekday-sleep-hours");
      await page.getByRole("button", { name: UI.describe }).click();
      await page.getByRole("menuitem", { name: UI.summary }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoAxeViolations(page, `summary dialog ${locale}`);
      await page.getByRole("button", { name: UI.compute }).click();
      await expect(page.getByRole("table", { name: /Summary measures|Medidas de resumen/ })).toBeVisible();
      await expectNoAxeViolations(page, `summary result ${locale}`);
    });

    test("old bikeshare slugs show a replacement notice instead of new rows", async ({ page }) => {
      await page.goto("/?dataset=bikeshare");
      await expect(page.getByText(/This dataset was replaced\. Open nhts-trips|Este conjunto de datos fue reemplazado\. Abra nhts-trips/).first()).toBeVisible();
      await expect(page.getByRole("link", { name: /Open nhts-trips|Abrir nhts-trips/ }).first()).toBeVisible();
      await expect(page.getByRole("grid")).toBeVisible();
      await expect(page.locator(".pill").filter({ hasText: /12 rows, 3 columns|12 filas, 3 columnas/ })).toBeVisible();
      await expectNoAxeViolations(page, `replaced bikeshare notice ${locale}`);
      await page.getByRole("link", { name: /Open nhts-trips|Abrir nhts-trips/ }).first().click();
      await expect(page.getByRole("grid", { name: /Household Travel Trips data grid|Cuadrícula de datos de .*Household Travel Trips/ })).toBeVisible();
      await expect(page.locator(".pill").filter({ hasText: /60 rows, 5 columns|60 filas, 5 columnas/ })).toBeVisible();
    });

    test("old chick-weights slug shows a replacement notice", async ({ page }) => {
      await page.goto("/?dataset=chick-weights-by-feed");
      await expect(page.getByText(/This dataset was replaced\. Open oat-yields-by-variety|Este conjunto de datos fue reemplazado\. Abra oat-yields-by-variety/).first()).toBeVisible();
      await expect(page.getByRole("link", { name: /Open oat-yields-by-variety|Abrir oat-yields-by-variety/ }).first()).toBeVisible();
      await expectNoAxeViolations(page, `replaced chick-weights notice ${locale}`);
    });

    test("320 px viewport has zero axe violations and no page overflow", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 720 });
      await page.goto("/?dataset=nhts-trips");
      await expect(page.getByRole("grid")).toBeVisible();
      await expectNoPageOverflow(page);
      await expectNoAxeViolations(page, `320px data ${locale}`);
      await page.getByRole("tab", { name: UI.results }).click();
      await expectNoPageOverflow(page);
      await expectNoAxeViolations(page, `320px results ${locale}`);
    });
  });
}
