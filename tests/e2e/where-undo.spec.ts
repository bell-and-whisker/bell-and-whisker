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

test("Where limits a summary without changing the table", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await expectNoAxeViolations(page, "where dialog");
  await page.getByText("Where: none").click();
  await page.getByLabel("Where column").selectOption("Sleep");
  await page.getByLabel("Comparison", { exact: true }).selectOption("ge");
  await page.getByLabel("Value", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByText(/Where: Sleep ge 10/)).toBeVisible();
  await expect(page.getByText("15 rows, 1 column", { exact: true })).toBeVisible();
  const n = await page.getByRole("table", { name: /Summary measures for Sleep/ }).locator("tbody td").first().innerText();
  expect(Number(n)).toBeLessThan(15);
  expect(Number(n)).toBeGreaterThan(0);
});

test("Filter can be undone", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Transform & Generate" }).click();
  await page.getByLabel("Tool").selectOption("filter");
  await page.getByLabel("Column", { exact: true }).selectOption("Sleep");
  await page.getByLabel("Comparison").selectOption("ge");
  await page.getByLabel("Value").fill("10");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("4 rows, 1 column", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Undo filter" }).click();
  await expect(page.getByText("15 rows, 1 column", { exact: true })).toBeVisible();
});

test("Where fields are operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Summary Measures" }).focus();
  await page.keyboard.press("Enter");
  await page.getByText("Where: none").click();
  await page.getByLabel("Where column").focus();
  await page.getByLabel("Where column").selectOption("Sleep");
  await page.getByLabel("Value", { exact: true }).focus();
  await page.keyboard.type("10");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Where: Sleep/)).toBeVisible();
});

test("Spanish Where labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describir", exact: true }).click();
  await page.getByRole("menuitem", { name: "Medidas de resumen" }).click();
  await page.locator("details.fold summary").click();
  await expect(page.getByLabel("Columna de la condición")).toBeVisible();
  await expectNoAxeViolations(page, "spanish where dialog");
});

test("screen reader hears the Where column", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByText("Where: none").click();
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Where column").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Where column/, "where column");
});
