import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";
import {
  clearSpokenLog,
  expectPhrase,
  installVirtualScreenReader,
  speakThrough,
  startVirtualScreenReader,
} from "./virtual-screen-reader";

test.use({ serviceWorkers: "block" });

async function openCustom(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: /Probability|Probabilidad/, exact: true }).click();
  await page.getByRole("menuitem", { name: /Custom Discrete Distribution|Distribución discreta personalizada/ }).click();
}

test("custom discrete mean and SD are shown and pass axe", async ({ page }) => {
  await page.goto("/");
  await openCustom(page);
  await expect(page.getByText(/Mean = 1\.1/)).toBeVisible();
  await expect(page.getByText(/Standard deviation = 0\.7/)).toBeVisible();
  await expectNoAxeViolations(page, "custom discrete moments");
});

test("custom discrete pairs are operable from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Custom Discrete Distribution" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Values and probabilities, as value, probability pairs separated by semicolons").focus();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("0, 0.5; 2, 0.5");
  await expect(page.getByText(/Mean = 1/)).toBeVisible();
});

test("Spanish custom discrete moments are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/");
  await openCustom(page);
  await expect(page.getByText(/Media = 1\.1/)).toBeVisible();
  await expect(page.getByText(/Desviación estándar = 0\.7/)).toBeVisible();
});

test("screen reader hears the custom discrete mean", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/");
  await openCustom(page);
  await startVirtualScreenReader(page);
  await page.getByLabel("Values and probabilities, as value, probability pairs separated by semicolons").focus();
  expectPhrase(await speakThrough(page, 8), /Mean[\s\S]*1\.1000/, "discrete mean");
});
