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

async function openStackedMeans(page: import("@playwright/test").Page) {
  await page.goto("/?dataset=lab-california-wages-by-sex");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Two Means" }).click();
  await page.getByRole("radio", { name: "One column and a group column" }).check();
  await page.getByLabel("Response column").selectOption("AnnualWages");
  await page.getByLabel("Group column", { exact: true }).selectOption("Sex");
}

test("Two Means can compare groups stored in one column", async ({ page }) => {
  await openStackedMeans(page);
  await expectNoAxeViolations(page, "stacked two means dialog");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: "Two Means test" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Sample 1", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Sample 2", exact: true })).toBeVisible();
});

test("Two Proportions can compare groups stored in one column", async ({ page }) => {
  await page.goto("/?dataset=lab-california-wages-by-sex");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "Two Proportions" }).click();
  await page.getByRole("radio", { name: "One column and a group column" }).check();
  await page.getByLabel("Column", { exact: true }).selectOption("Over100k");
  await page.getByLabel("Group column", { exact: true }).selectOption("Sex");
  await page.getByLabel("Success value").fill("Yes");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: "Two-proportion z test" })).toBeVisible();
});

test("stacked Two Means is operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=lab-california-wages-by-sex");
  await page.getByRole("button", { name: "Inference", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Two Means" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("radio", { name: "One column and a group column" }).focus();
  await page.keyboard.press("Space");
  await page.getByLabel("Response column").selectOption("AnnualWages");
  await page.getByLabel("Group column", { exact: true }).selectOption("Sex");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("table", { name: "Two Means test" })).toBeVisible();
});

test("Spanish stacked layout labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=lab-california-wages-by-sex");
  await page.getByRole("button", { name: "Inferencia", exact: true }).click();
  await page.getByRole("menuitem", { name: "Dos medias" }).click();
  await expect(page.getByRole("radio", { name: "Una columna y una columna de grupo" })).toBeVisible();
  await expectNoAxeViolations(page, "spanish stacked two means");
});

test("screen reader hears the stacked layout choice", async ({ page }) => {
  await installVirtualScreenReader(page);
  await openStackedMeans(page);
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Group column", { exact: true }).focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Group column/, "group column");
});
