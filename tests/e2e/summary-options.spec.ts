import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";
import {
  expectPhrase,
  installVirtualScreenReader,
  speakThrough,
  startVirtualScreenReader,
} from "./virtual-screen-reader";

test.use({ serviceWorkers: "block" });

test("summary measures show variance, range, sum, mode, and CV", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  const table = page.getByRole("table", { name: /Summary measures for Sleep/ });
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Variance" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Range" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Sum" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Mode" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "CV" })).toBeVisible();
  await expectNoAxeViolations(page, "summary measures");
});

test("summary measures can use several columns", async ({ page }) => {
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByRole("checkbox", { name: "Uninsured" }).check();
  await page.getByRole("checkbox", { name: "Insured", exact: true }).check();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: "Summary measures for selected columns" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Uninsured", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Insured", exact: true })).toBeVisible();
});

test("summary column choices are operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Summary Measures" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("checkbox", { name: "Sleep" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
});

test("Spanish summary headers are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await expect(page.getByRole("columnheader", { name: "Varianza" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Rango" })).toBeVisible();
  await expectNoAxeViolations(page, "spanish summary measures");
});

test("screen reader hears the variance column", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await startVirtualScreenReader(page);
  expectPhrase(await speakThrough(page, 250), /Variance/, "variance header");
});
