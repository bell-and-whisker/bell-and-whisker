import { test, expect } from "@playwright/test";
import {
  clearSpokenLog,
  expectPhrase,
  installVirtualScreenReader,
  speakThrough,
  spokenLog,
  spokenText,
  startVirtualScreenReader,
} from "./virtual-screen-reader";

const MENUS = ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"] as const;

test.use({ serviceWorkers: "block" });
test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await installVirtualScreenReader(page);
});

test("dataset link, grid speech, menus, and a dialog", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(page.locator(".live")).toContainText(/Loaded Intro Stats - Weekday Sleep Hours/);
  await startVirtualScreenReader(page);

  const opened = await speakThrough(page, 220);
  expectPhrase(opened, /Skip to main content/, "skip link");
  expectPhrase(opened, /button, Workspace/, "Workspace menu");
  expectPhrase(opened, /Loaded Intro Stats - Weekday Sleep Hours/, "dataset loaded status");

  await page.locator('[data-r="0"][data-c="0"]').focus();
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expectPhrase(log, /Sleep, row 1, column 1, 5/, "first cell name, headers, position, and value");
  expectPhrase(log, /selected/, "focused cell selection");

  await clearSpokenLog(page);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  log = await spokenLog(page);
  expectPhrase(log, /Sleep, row 2, column 1, 10/, "next cell after ArrowDown");

  await clearSpokenLog(page);
  await page.keyboard.press("Shift+ArrowDown");
  await page.waitForTimeout(250);
  log = await spokenLog(page);
  expectPhrase(log, /Sleep, row 3, column 1, 7\.5/, "extended selection cell");
  expectPhrase(log, /selected/, "extended selection state");
  expectPhrase(log, /Selected Sleep, rows 2 to 3/, "range announcement");

  for (const name of MENUS) {
    await clearSpokenLog(page);
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("menu", { name })).toBeVisible();
    await page.waitForTimeout(150);
    log = await spokenLog(page);
    expectPhrase(log, new RegExp(`button, ${name}`), `${name} menu button`);
    const menuSpeech = await speakThrough(page, 30);
    expectPhrase(menuSpeech, /menuitem,/, `${name} menu item`);
    await page.keyboard.press("Escape");
  }

  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await expect(page.getByRole("dialog", { name: "Summary Measures" })).toBeVisible();
  await page.waitForTimeout(200);
  log = await spokenLog(page);
  expectPhrase(log, /dialog, Summary Measures/, "Summary Measures dialog");
  expectPhrase(log, /combobox, Column, Sleep/, "dialog column field");
  await page.keyboard.press("Escape");
});

test("Describe summary and histogram are spoken", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await clearSpokenLog(page);
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
  await page.waitForTimeout(250);
  let log = await spokenLog(page);
  expectPhrase(log, /Summary Measures computed/, "summary result announcement");

  log = await speakThrough(page, 280);
  expectPhrase(log, /Summary measures for Sleep/, "summary table caption");
  expectPhrase(log, /Histogram of/, "histogram name");
  expectPhrase(log, /Histogram of 15 values of Sleep/, "histogram alt text");
  expect(spokenText(log)).not.toMatch(/NaN|Infinity/);
});

test("probability result is spoken only after Compute", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await expect(page.getByRole("heading", { name: "Binomial Distribution", exact: true, level: 3 })).toBeVisible();
  await page.getByLabel("Area", { exact: true }).selectOption("left-strict");
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expect(spokenText(log)).not.toMatch(/P\(X < 5\)/);
  await expect(page.getByRole("status").filter({ hasText: "Enter the values, then choose Compute." })).toBeVisible();

  await clearSpokenLog(page);
  await page.locator("#main").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("status").filter({ hasText: "P(X < 5) = 0.3770" })).toBeVisible();
  await page.waitForTimeout(250);
  log = await spokenLog(page);
  expectPhrase(log, /P\(X < 5\) = 0\.3770/, "binomial probability after Compute");
});

test("inference decision sentence is spoken", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await clearSpokenLog(page);
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.locator(".live")).toContainText(/so we (do not )?reject/);
  await page.waitForTimeout(250);
  const log = await spokenLog(page);
  expectPhrase(log, /One Mean computed/, "inference completion");
  expectPhrase(log, /P-value is .+, which is (not )?less than .+, so we (do not )?reject/, "decision sentence");
});

test("simulation pause and resume are spoken", async ({ page }) => {
  await page.goto("/simulations/01-law-of-large-numbers.html");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await startVirtualScreenReader(page);
  await page.getByLabel("Speed").selectOption("slow");
  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Flip 100" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.locator("#live")).toContainText("Paused.");
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expectPhrase(log, /Paused/, "pause announcement");

  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#live")).toContainText("Resumed.");
  await page.waitForTimeout(200);
  log = await spokenLog(page);
  expectPhrase(log, /Resumed/, "resume announcement");
});

test("survey builder labels and errors are spoken", async ({ page }) => {
  await page.goto("/");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger" }).click();
  await expect(page.getByRole("tab", { name: "Survey builder" })).toBeVisible();
  const log = await speakThrough(page, 180);
  expectPhrase(log, /Survey id/, "survey id label");
  expectPhrase(log, /Survey title/, "survey title label");
  expectPhrase(log, /Question label/, "question label");

  await page.getByLabel("Survey title").fill("");
  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Export survey definition" }).click();
  await expect(page.getByRole("alert")).toContainText(/missing required fields|survey/i);
  await page.waitForTimeout(200);
  const after = await spokenLog(page);
  expectPhrase(after, /missing required fields|could not be saved|survey/i, "survey validation error");
});
