import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("a saved session restores summary, one mean, and histogram results", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined });
  });
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  const summary = page.getByRole("table", { name: /Summary measures/ });
  await expect(summary).toBeVisible();
  const mean = await summary.locator("tbody td").nth(1).innerText();

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("button", { name: "Compute" }).click();
  const pValue = await page.getByRole("table", { name: "One Mean test" }).locator("tbody td").last().innerText();

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histogram" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  await page.getByRole("button", { name: "Show data table" }).click();
  const histogramTable = (await page.getByRole("table").filter({ hasText: /Frequency|Count|Bin/ }).first().innerText()).replace(/\s+/g, " ");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Save Project" }).click();
  const download = await downloadPromise;
  const dir = mkdtempSync(join(tmpdir(), "bw-project-"));
  const path = join(dir, "session.bwproj.json");
  await download.saveAs(path);
  const saved = JSON.parse(readFileSync(path, "utf8")) as { schemaVersion: number; recipes: unknown[] };
  expect(saved.schemaVersion).toBe(2);
  expect(saved.recipes).toHaveLength(3);
  expect(JSON.stringify(saved)).not.toContain(pValue);

  await page.goto("/");
  await page.getByLabel("Open project file").setInputFiles(path);
  await expect(page.getByRole("status")).toContainText("Project opened: 3 analyses restored");
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  await page.getByRole("button", { name: "Show data table" }).click();
  const restoredHistogram = (await page.getByRole("table").filter({ hasText: /Frequency|Count|Bin/ }).first().innerText()).replace(/\s+/g, " ");
  expect(restoredHistogram).toBe(histogramTable);
  await expectNoAxeViolations(page, "restored histogram");
  expect(mean.length).toBeGreaterThan(0);
  expect(pValue.length).toBeGreaterThan(0);
});

test("a saved session restores a coin simulation and histogram markers", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "showSaveFilePicker", { value: undefined });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Coin Flips" }).click();
  await page.getByLabel("Number of trials").fill("12");
  await page.getByLabel("Seed (optional)").fill("2027");
  await page.getByRole("button", { name: "Run" }).click();
  await expect(page.getByText("Seed 2027")).toBeVisible();

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histogram" }).click();
  await page.getByRole("button", { name: "Compute" }).click();
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  await expect(page.locator("svg.chart")).toContainText("Mean ");
  const markerText = await page.locator("svg.chart desc").textContent();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Save Project" }).click();
  const download = await downloadPromise;
  const dir = mkdtempSync(join(tmpdir(), "bw-session-"));
  const path = join(dir, "markers.bwproj.json");
  await download.saveAs(path);
  const saved = JSON.parse(readFileSync(path, "utf8")) as { recipes: Array<{ id: string; options: { seed?: number; markMean?: boolean; markMedian?: boolean } }> };
  expect(saved.recipes.map((recipe) => recipe.id)).toEqual(["coins", "histogram"]);
  expect(saved.recipes[0]?.options.seed).toBe(2027);
  expect(saved.recipes[1]?.options.markMean).toBe(true);
  expect(saved.recipes[1]?.options.markMedian).toBe(true);

  await page.goto("/");
  await page.getByLabel("Open project file").setInputFiles(path);
  await expect(page.getByRole("status")).toContainText("Project opened: 2 analyses restored");
  await expect(page.getByLabel("Mark mean")).toBeChecked();
  await expect(page.getByLabel("Mark median")).toBeChecked();
  expect(await page.locator("svg.chart desc").textContent()).toBe(markerText);
  await expect(page.locator("svg.chart")).toContainText("Median ");
  await expectNoAxeViolations(page, "restored markers");
});

test("a version 1 project still opens", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Open project file").setInputFiles("tests/fixtures/project-v1.bwproj.json");
  await expect(page.getByRole("heading", { name: "Dataset: Saved hours" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Opened project");
  await expect(page.getByRole("gridcell", { name: "Hours, 7", exact: true })).toBeVisible();
});
