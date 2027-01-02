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

test("sampling distribution reports the mean and SD of sample proportions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sampling Distribution" }).click();
  await page.getByLabel("Success probability").fill("0.4");
  await page.getByLabel("Sample size").fill("30");
  await page.getByLabel("Number of samples").fill("1000");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "Mean of sample proportions" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "SD of sample proportions" })).toBeVisible();
  await expectNoAxeViolations(page, "sampling distribution");
});

test("frequency table can bin numeric values", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Frequency Table" }).click();
  await page.getByLabel("Grouped frequency table (class intervals)").check();
  await page.getByLabel("Start at").fill("6");
  await page.getByLabel("Width").fill("1");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "[6 to 7)" })).toBeVisible();
  await expectNoAxeViolations(page, "grouped frequency table");
});

test("a second table stays open and can be selected again", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "New Table" }).click();
  await expect(page.getByLabel("Open table")).toBeVisible();
  await page.getByLabel("Open table").selectOption({ index: 1 });
  await expect(page.getByRole("heading", { name: /Sleep/ })).toBeVisible();
});

test("bar chart can use summary counts in Pareto order", async ({ page }) => {
  await page.goto("/?dataset=lab-health-insurance-by-region");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Bar Chart" }).click();
  await page.getByLabel("With summary").check();
  await page.getByLabel("Row variable").selectOption("Region");
  await page.getByLabel("Column variable").selectOption("Uninsured");
  await page.getByLabel("Order by count descending").check();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.locator("svg.chart")).toBeVisible();
  await expectNoAxeViolations(page, "summary Pareto bar chart");
});

test("random data can store exponential sample means", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Transform & Generate" }).click();
  await page.getByLabel("Tool").selectOption("random");
  await page.getByLabel("Distribution").selectOption("exponential");
  await page.getByRole("textbox", { name: "Mean", exact: true }).fill("2");
  await page.getByLabel("Store sample means").check();
  await page.getByLabel("Count").fill("4");
  await page.getByLabel("Sample size").fill("5");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText(/Added sample means column Result/)).toBeVisible();
  await expect(page.getByRole("gridcell", { name: /Result, [0-9]/ })).toHaveCount(4);
});

test("gap dialogs are operable from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Sampling Distribution" }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Compute" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("cell", { name: "Mean of sample proportions" })).toBeVisible();
});

test("Spanish gap labels are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/");
  await page.getByRole("button", { name: "Simular", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Distribución muestral" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Espacio de trabajo", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Tabla nueva" })).toBeVisible();
});

test("screen reader hears the sampling distribution fields", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sampling Distribution" }).click();
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Success probability").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Success probability/, "success probability");
});
