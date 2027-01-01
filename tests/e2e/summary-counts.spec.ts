import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";
import {
  clearSpokenLog,
  expectPhrase,
  installVirtualScreenReader,
  spokenLog,
  startVirtualScreenReader,
} from "./virtual-screen-reader";

test.use({ serviceWorkers: "block" });

test("contingency table and chi-square read summary counts", async ({ page }) => {
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await expect(page.getByRole("grid")).toBeVisible();
  await page.getByRole("button", { name: "Relationships", exact: true }).click();
  await page.getByRole("menuitem", { name: "Contingency Table" }).click();
  await page.getByLabel("With summary").check();
  await expectNoAxeViolations(page, "summary contingency dialog");
  await page.getByLabel("Row label column").selectOption("Region");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "2346", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "337880", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Chi-Square Independence" }).click();
  await page.getByLabel("With summary").check();
  await page.getByLabel("Row label column").selectOption("Region");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "Northeast", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "P-value" })).toBeVisible();
  await expectNoAxeViolations(page, "summary chi-square result");
});

test("summary contingency dialog is operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await page.getByRole("button", { name: "Relationships", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Contingency Table" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("With summary").focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("cell", { name: "2346", exact: true })).toBeVisible();
});

test("Spanish summary contingency labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await page.getByRole("button", { name: "Relaciones", exact: true }).click();
  await page.getByRole("menuitem", { name: "Tabla de contingencia" }).click();
  await page.getByLabel("Con resumen").check();
  await expect(page.getByLabel("Columna de etiquetas de fila")).toBeVisible();
  await expectNoAxeViolations(page, "spanish summary contingency dialog");
});

test("screen reader hears the summary contingency fields", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await page.getByRole("button", { name: "Relationships", exact: true }).click();
  await page.getByRole("menuitem", { name: "Contingency Table" }).click();
  await page.getByLabel("With summary").check();
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Row label column").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Row label column/, "row label field");
});
