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

async function openGof(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: /Inference|Inferencia/, exact: true }).click();
  await page.getByRole("menuitem", { name: /Chi-Square Goodness-of-Fit|Chi-cuadrado de bondad de ajuste/ }).click();
}

test("goodness-of-fit uses claimed proportions", async ({ page }) => {
  await page.goto("/");
  await openGof(page);
  await expectNoAxeViolations(page, "goodness-of-fit dialog");
  await page.getByLabel("Or enter observed counts, separated by commas").fill("10, 20, 30");
  await page.getByLabel("Expected").selectOption("proportions");
  await page.getByLabel("Claimed proportions, separated by commas").fill("0.2, 0.3, 0.5");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "12.0000", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "18.0000", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "P-value" })).toBeVisible();
  await expectNoAxeViolations(page, "goodness-of-fit result");
});

test("claimed proportions are operable from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Inference", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Chi-Square Goodness-of-Fit" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Or enter observed counts, separated by commas").focus();
  await page.keyboard.type("10, 20, 30");
  await page.getByLabel("Expected").selectOption("proportions");
  await page.getByLabel("Claimed proportions, separated by commas").focus();
  await page.keyboard.type("0.2, 0.3, 0.5");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("columnheader", { name: "P-value" })).toBeVisible();
});

test("Spanish claimed-proportion labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/");
  await openGof(page);
  await expect(page.getByLabel("Esperado")).toBeVisible();
  await page.getByLabel("Esperado").selectOption("proportions");
  await expect(page.getByLabel("Proporciones afirmadas, separadas por comas")).toBeVisible();
  await expectNoAxeViolations(page, "spanish goodness-of-fit dialog");
});

test("screen reader hears the expected-proportion choice", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/");
  await openGof(page);
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Expected").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Expected/, "expected choice");
});
