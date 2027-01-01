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

async function openTool(page: import("@playwright/test").Page, tool: string) {
  await page.getByRole("button", { name: /Workspace|Espacio de trabajo/, exact: true }).click();
  await page.getByRole("menuitem", { name: /Transform & Generate|Transformar y generar/ }).click();
  await page.getByLabel(/Tool|Herramienta/).selectOption(tool);
}

test("binomial counts and discrete uniform values are written to new columns", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await openTool(page, "binomial");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoAxeViolations(page, "binomial dialog");
  await page.getByLabel("New column name").fill("Binomial1");
  await page.getByLabel("Number of trials").fill("20");
  await page.getByLabel("Success probability").fill("0.2496");
  await page.getByLabel("Count").fill("8");
  await page.getByLabel("Seed").fill("12641");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^Binomial1$/ })).toBeVisible();
  await expect(page.locator('[data-r="0"][data-c="1"]')).toHaveText("5");
  await expect(page.locator('[data-r="7"][data-c="1"]')).toHaveText("5");

  await openTool(page, "uniform");
  await page.getByLabel("New column name").fill("Start");
  await page.getByLabel("Minimum").fill("1");
  await page.getByLabel("Maximum").fill("6");
  await page.getByLabel("Count").fill("8");
  await page.getByLabel("Seed").fill("2027");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^Start$/ })).toBeVisible();
  await expect(page.locator('[data-r="0"][data-c="2"]')).toHaveText("6");
});

test("binomial dialog is operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Workspace", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Transform & Generate" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Tool").selectOption("binomial");
  await page.getByLabel("Count").focus();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("8");
  await page.getByLabel("Seed").focus();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("12641");
  await page.getByRole("button", { name: "Apply" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".header-row .colhead", { hasText: /^Result$/ })).toBeVisible();
});

test("Spanish binomial labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours");
  await openTool(page, "binomial");
  await expect(page.getByLabel("Número de ensayos")).toBeVisible();
  await expect(page.getByLabel("Probabilidad de éxito")).toBeVisible();
  await expectNoAxeViolations(page, "spanish binomial dialog");
});

test("screen reader hears the trial and probability fields", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=weekday-sleep-hours");
  await openTool(page, "binomial");
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Number of trials").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Number of trials/, "trials field");
  await clearSpokenLog(page);
  await page.getByLabel("Success probability").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Success probability/, "probability field");
});
