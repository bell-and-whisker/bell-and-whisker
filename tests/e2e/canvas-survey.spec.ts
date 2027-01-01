import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("Canvas survey import opens a cleaned table and announces the summary", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-classic-student-analysis.csv");
  await expect(page.getByRole("status")).toContainText("Imported 3 responses");
  await expect(page.getByRole("status")).toContainText("sleep_hrs");
  await expect(page.getByRole("status")).toContainText("Dropped 1 blank row");
  await expect(page.getByRole("status")).toContainText("Left 1 unreadable numeric value blank");
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^sleep_hrs$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save cleaned CSV" })).toBeVisible();
  await expect(page.getByRole("grid")).not.toContainText("Synthetic Student");
  await expectNoAxeViolations(page, "canvas survey import");
});

test("dropping a New Quizzes Student Analysis CSV on the grid imports it", async ({ page }) => {
  await page.goto("/");
  const csv = readFileSync("tests/fixtures/canvas-new-quizzes-student-analysis.csv", "utf8");
  await page.locator(".pane-data").evaluate((node, text) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([text], "student-analysis.csv", { type: "text/csv" }));
    node.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, csv);
  await expect(page.getByRole("status")).toContainText("Imported 2 responses");
  await expect(page.locator(".header-row .colhead", { hasText: /^commute$/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "commute, Drive", exact: true })).toBeVisible();
});
