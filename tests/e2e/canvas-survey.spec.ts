import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

async function openClassicImport(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-classic-student-analysis.csv");
}

test("Canvas survey import reviews columns, flags k under 5, and opens after merging", async ({ page }) => {
  await openClassicImport(page);
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Imported 3 responses");
  await expect(page.getByRole("status")).toContainText("fewer than 5");
  await expect(dialog.getByRole("alert")).toContainText("fewer than 5");
  await expectNoAxeViolations(page, "canvas survey review");
  await expect(dialog.getByLabel("Column name for Typical hours of sleep per night (hours)")).toHaveValue("sleep_hrs");
  await dialog.getByLabel("Column name for Primary commute mode").fill("travel_mode");
  await dialog.getByLabel("Type for Height (inches)").selectOption("choice");
  await dialog.getByLabel("Type for Height (inches)").selectOption("number");
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.getByRole("status")).toContainText("fewer than 5");
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Merge small categories into Other" }).click();
  await expect(page.getByRole("status")).toContainText("Merged small categories");
  if (await dialog.getByRole("alert").count()) {
    await dialog.getByRole("button", { name: "Suppress small categories" }).click();
  }
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^sleep_hrs$/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^travel_mode$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save cleaned CSV" })).toBeVisible();
  await expect(page.getByRole("grid")).not.toContainText("Synthetic Student");
  await expectNoAxeViolations(page, "canvas survey import");
});

test("dropping a New Quizzes Student Analysis CSV on the grid opens the review", async ({ page }) => {
  await page.goto("/");
  const csv = readFileSync("tests/fixtures/canvas-new-quizzes-student-analysis.csv", "utf8");
  await page.locator(".pane-data").evaluate((node, text) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([text], "student-analysis.csv", { type: "text/csv" }));
    node.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, csv);
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Imported 2 responses");
  await dialog.getByRole("button", { name: "Suppress small categories" }).click();
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^commute$/ })).toBeVisible();
});

test("an anonymous Classic export with arbitrary questions can be renamed before opening", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-anonymous-classic.csv");
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(dialog.getByLabel("Column name for How many hours did you sleep last night?")).toHaveValue("how_many_hours_did_you_sleep");
  await dialog.getByLabel("Column name for How many hours did you sleep last night?").fill("sleep_last_night");
  await expect(dialog.getByRole("alert")).toContainText("Cafeteria");
  await dialog.getByRole("button", { name: "Merge small categories into Other" }).click();
  if (await dialog.getByRole("alert").count()) {
    await dialog.getByRole("button", { name: "Suppress small categories" }).click();
  }
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^sleep_last_night$/ })).toBeVisible();
  await expect(page.getByRole("grid")).not.toContainText("Cafeteria");
});
