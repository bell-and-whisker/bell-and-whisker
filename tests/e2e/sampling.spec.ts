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

async function openSample(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: /Workspace|Espacio de trabajo/, exact: true }).click();
  await page.getByRole("menuitem", { name: /Transform & Generate|Transformar y generar/ }).click();
  await page.getByLabel(/Tool|Herramienta/).selectOption("sample");
}

test("random sample writes Sample columns and keeps the original rows", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await openSample(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoAxeViolations(page, "random sample dialog");
  await page.getByLabel("Sample size").fill("5");
  await page.getByLabel("Seed", { exact: true }).fill("2027");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^Sample\(Sleep\)$/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "Sample(Sleep), 11", exact: true })).toBeVisible();
  await expect(page.locator('[data-r="0"][data-c="1"]')).toHaveText("11");
  await expect(page.locator('[data-r="4"][data-c="1"]')).toHaveText("5");
  await expect(page.locator('[data-r="5"][data-c="1"]')).toHaveText("");
  await expect(page.getByRole("gridcell", { name: "Sleep, 5", exact: true }).first()).toBeVisible();
  await expect(page.locator(".pill")).toContainText("15 rows, 2 columns");
  await expect(page.locator(".live")).toContainText("Seed 2027");
});

test("repeated samples store a mean for each sample", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await openSample(page);
  await page.getByLabel("Sample size").fill("2");
  await page.getByLabel("Number of samples").fill("4");
  await page.getByLabel("Seed", { exact: true }).fill("2027");
  await page.getByLabel("Stored statistic column").fill("m2");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^m2$/ })).toBeVisible();
  await expect(page.locator(".pill")).toContainText("15 rows, 2 columns");
  await expect(page.locator('[data-r="0"][data-c="1"]')).not.toHaveText("");
  await expect(page.locator('[data-r="3"][data-c="1"]')).not.toHaveText("");
  await expect(page.locator('[data-r="4"][data-c="1"]')).toHaveText("");
});

test("Where limits a sample to matching rows", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await openSample(page);
  await page.getByLabel("Sample size").fill("2");
  await page.getByLabel("Seed", { exact: true }).fill("2027");
  await page.getByLabel("Where column").selectOption("Sleep");
  await page.getByLabel("Comparison").selectOption("ge");
  await page.getByLabel("Value").fill("10");
  await page.getByRole("button", { name: "Apply" }).click();
  const first = page.locator('[data-r="0"][data-c="1"]');
  const second = page.locator('[data-r="1"][data-c="1"]');
  await expect(first).not.toHaveText("");
  await expect(second).not.toHaveText("");
  expect(Number((await first.innerText()).trim())).toBeGreaterThanOrEqual(10);
  expect(Number((await second.innerText()).trim())).toBeGreaterThanOrEqual(10);
  await expect(page.locator('[data-r="2"][data-c="1"]')).toHaveText("");
});

test("sample dialog is operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Workspace", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Transform & Generate" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Tool").focus();
  await page.getByLabel("Tool").selectOption("sample");
  await page.getByLabel("Sample size").focus();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("5");
  await page.getByLabel("Seed", { exact: true }).focus();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("2027");
  await page.getByRole("button", { name: "Apply" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".header-row .colhead", { hasText: /^Sample\(Sleep\)$/ })).toBeVisible();
});

test("Spanish sample dialog labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours");
  await openSample(page);
  await expect(page.getByLabel("Tamaño de muestra")).toBeVisible();
  await expect(page.getByText("Usar una semilla nueva")).toBeVisible();
  await expectNoAxeViolations(page, "spanish random sample dialog");
});

test("screen reader hears the sample size and seed fields", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=weekday-sleep-hours");
  await openSample(page);
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Sample size").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Sample size/, "sample size field");
  await clearSpokenLog(page);
  await page.getByLabel("Seed", { exact: true }).focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Seed/, "seed field");
});
