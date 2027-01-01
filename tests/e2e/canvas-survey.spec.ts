import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

async function openClassicImport(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-classic-student-analysis.csv");
}

test("Canvas survey import opens locally with the privacy flag, and save asks first", async ({ page }) => {
  await openClassicImport(page);
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Imported 3 responses");
  await expect(page.getByRole("status")).toContainText("fewer than 5");
  await expect(dialog.getByRole("alert")).toContainText("fewer than 5");
  await expect(dialog.getByRole("alert")).not.toContainText(" and ");
  await expectNoAxeViolations(page, "canvas survey review");
  await expect(dialog.getByLabel("Column name for Typical hours of sleep per night (hours)")).toHaveValue("sleep_hrs");
  await dialog.getByLabel("Column name for Primary commute mode").fill("travel_mode");
  await dialog.getByLabel("Type for Height (inches)").selectOption("choice");
  await dialog.getByLabel("Type for Height (inches)").selectOption("number");
  await dialog.getByRole("button", { name: "Save cleaned CSV" }).click();
  await expect(dialog.getByRole("button", { name: "I understand, save anyway" })).toBeVisible();
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("fewer than 5");
  await expect(page.getByRole("status")).toContainText("fewer than 5");
  await expect(page.locator(".header-row .colhead", { hasText: /^sleep_hrs$/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^travel_mode$/ })).toBeVisible();
  await page.getByRole("button", { name: "Save cleaned CSV" }).click();
  await expect(page.getByRole("button", { name: "I understand, save anyway" })).toBeVisible();
  await page.getByRole("button", { name: "Merge small categories into Other" }).click();
  await expect(page.getByRole("grid")).not.toContainText("Synthetic Student");
  await expectNoAxeViolations(page, "canvas survey import");
});

test("the stricter check flags pairwise combinations", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-pair-check.csv");
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(dialog.getByText("Privacy check: every category has at least 5 responses.")).toBeVisible();
  await dialog.getByLabel("Stricter check: also flag pairwise combinations").check();
  await expect(dialog.getByRole("alert")).toContainText(" and ");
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
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^sleep_last_night$/ })).toBeVisible();
  await expect(page.getByRole("grid")).toContainText("Cafeteria");
});

test("a named New Quizzes export warns before opening when an answer still identifies a student", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-new-quizzes-named.csv");
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  const identity = dialog.getByRole("alert").filter({ hasText: "Identity check" });
  await expect(identity).toContainText("email-like");
  await expect(identity).toContainText("name that was removed");
  await expect(identity).not.toContainText("Synthetic Student");
  await expect(identity).not.toContainText("example.edu");
  await expect(page.getByRole("status")).toContainText("Identity check");
  await dialog.getByRole("button", { name: "Open dataset" }).click();
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "I understand, open anyway" }).click();
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^favorite_study_place$/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^name$/ })).toHaveCount(0);
  await expect(page.locator(".header-row .colhead", { hasText: /^email$/ })).toHaveCount(0);
});

test("a 31-question New Quizzes export becomes one column per question", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Import Canvas survey results" }).click();
  await page.getByLabel("Import Canvas survey results file").setInputFiles("tests/fixtures/canvas-new-quizzes-31.csv");
  const dialog = page.getByRole("dialog", { name: "Import Canvas survey results" });
  await expect(page.getByRole("status")).toContainText("Imported 30 responses");
  await expect(page.getByRole("status")).toContainText("Kept the latest attempt");
  await expect(dialog.getByLabel("Drop essay columns")).toBeChecked();
  await expect(dialog.getByLabel("Column name for Question 1", { exact: true })).toHaveValue("question_1");
  await expect(dialog.getByLabel("Type for Question 16", { exact: true })).toHaveValue("text");
  await expect(dialog).not.toContainText("Fake Student");
  await expectNoAxeViolations(page, "31 question canvas review");
  await dialog.getByRole("button", { name: "Open cleaned class dataset" }).click();
  await expect(page.getByRole("grid", { name: /Canvas class survey data grid/ })).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^question_16$/ })).toHaveCount(0);
  await expect(page.locator(".header-row .colhead", { hasText: /^question_1$/ })).toBeVisible();
  await expect(page.getByRole("grid")).not.toContainText("Fake Student");
  await expectNoAxeViolations(page, "cleaned class dataset");
});
