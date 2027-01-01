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
  await expect(page.getByRole("heading", { level: 1, name: "Bell and Whisker" })).toBeVisible();
  await expect(page.locator(".pill").filter({ hasText: "15 rows, 1 column" })).toBeVisible();
  await startVirtualScreenReader(page);

  const opened = await speakThrough(page, 220);
  expectPhrase(opened, /Skip to main content/, "skip link");
  expectPhrase(opened, /button, Workspace/, "Workspace menu");
  expectPhrase(opened, /Loaded Intro Stats - Weekday Sleep Hours/, "dataset loaded status");
  expect(opened.join("\n")).toMatch(/heading, Bell and Whisker, level 1/);
  expect(opened.join("\n")).not.toMatch(/heading, Bell and Whisker ui-v/i);
  expect(spokenText(opened)).not.toMatch(/rows times/i);

  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-label", /data grid$/);
  await expect(grid).toHaveAttribute("aria-rowcount", "15");
  await expect(page.locator('[role="row"][aria-rowindex="1"]')).toHaveCount(1);
  await expect(page.getByRole("rowheader", { name: "case 1", exact: true })).toBeVisible();
  await expect(page.locator(".header-row").getByText("#", { exact: true })).toBeVisible();

  await clearSpokenLog(page);
  await page.locator('[data-r="0"][data-c="0"]').focus();
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expectPhrase(log, /\b5\b/, "first cell value");
  expect(spokenText(log)).not.toMatch(/Use arrow keys to move, Enter to edit, and paste to insert values/);
  const gridMentions = spokenText(log).split("Weekday Sleep Hours data grid").length - 1;
  expect(gridMentions).toBeLessThanOrEqual(1);

  await clearSpokenLog(page);
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  log = await spokenLog(page);
  expectPhrase(log, /\b10\b/, "next cell after ArrowDown");
  await expect(page.locator('[data-r="1"][data-c="0"]')).toBeFocused();
  await expect(page.locator('[role="row"][aria-rowindex="2"] [data-r="1"]')).toHaveCount(1);

  await clearSpokenLog(page);
  await page.keyboard.press("Shift+ArrowDown");
  await page.waitForTimeout(250);
  log = await spokenLog(page);
  expectPhrase(log, /7\.5/, "extended selection cell");
  expectPhrase(log, /selected/, "extended selection state");
  expectPhrase(log, /Selected Sleep, rows 2 to 3/, "range announcement");
  expect(spokenText(log)).not.toMatch(/rows 2 to 3\.\./);

  for (const name of MENUS) {
    await clearSpokenLog(page);
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("menu", { name })).toBeVisible();
    await page.waitForTimeout(150);
    log = await spokenLog(page);
    expectPhrase(log, new RegExp(`button, ${name}`), `${name} menu button`);
    const menuSpeech = await speakThrough(page, 30);
    expectPhrase(menuSpeech, /menuitem,/, `${name} menu item`);
    const firstItem = page.getByRole("menu", { name }).getByRole("menuitem").first();
    const itemName = (await firstItem.innerText()).replace(/\s+/g, " ").trim();
    await clearSpokenLog(page);
    await firstItem.focus();
    const itemPhrase = spokenText(await spokenLog(page));
    const repeats = itemPhrase.split(itemName).length - 1;
    expect(repeats, `${name} menu item label should be spoken once`).toBe(1);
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
  expect(spokenText(log)).not.toMatch(/\bblank\b/i);
  await expect(page.locator("#one-col")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeFocused();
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
  await expect(page.locator("#results-h")).toBeFocused();
  await page.waitForTimeout(250);
  let log = await spokenLog(page);
  expectPhrase(log, /Summary Measures computed/, "summary result announcement");
  expectPhrase(log, /Summary Measures/, "focus moved to the results heading");
  expect(spokenText(log)).not.toMatch(/Skip to main content/);
  expect(spokenText(log)).not.toMatch(/computed\.\./);

  log = await speakThrough(page, 280);
  expectPhrase(log, /Summary measures for Sleep/, "summary table caption");
  expectPhrase(log, /Histogram of/, "histogram name");
  expectPhrase(log, /Bars show frequency/, "histogram frequency sentence");
  expectPhrase(log, /Tallest bar is \d+/, "complete histogram description");
  expect(spokenText(log)).not.toMatch(/NaN|Infinity/);
});

test("histogram mean and median markers are spoken", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histogram" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  const log = await speakThrough(page, 220);
  expectPhrase(log, /The mean/, "histogram marker description");
  expectPhrase(log, /median/, "histogram median description");
});

test("probability result is spoken only after Compute", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await expect(page.getByRole("heading", { name: "Binomial Distribution", exact: true, level: 2 })).toBeVisible();
  await page.getByLabel("x", { exact: true }).fill("4");
  await expect(page.getByRole("status").filter({ hasText: /P\(X ≤ 4\)/ })).toBeVisible();
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expect(spokenText(log)).not.toMatch(/P of X less than or equal to 4 equals 0\.3770/);

  await clearSpokenLog(page);
  await page.locator("#main").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("status").filter({ hasText: /P\(X ≤ 4\)/ })).toBeVisible();
  await expect(page.locator("#results-h")).toBeFocused();
  await page.waitForTimeout(250);
  log = await spokenLog(page);
  expectPhrase(log, /P of X less than or equal to 4 equals 0\.3770/, "binomial probability after Compute");
  expect(spokenText(log)).not.toMatch(/P\(X less 4\)/);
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
  await expect(page.locator("#results-h")).toBeFocused();
  await page.waitForTimeout(250);
  const log = await spokenLog(page);
  expectPhrase(log, /One Mean computed/, "inference completion");
  expectPhrase(log, /P-value is .+, which is (not )?less than .+, so we (do not )?reject H-naught/, "decision sentence");
  expect(spokenText(log)).not.toMatch(/subscript 0|H null/);
  expect(spokenText(log)).not.toMatch(/Skip to main content/);
});

test("simulation pause and resume are spoken", async ({ page }) => {
  await page.goto("/simulations/01-law-of-large-numbers.html");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await startVirtualScreenReader(page);
  await page.getByLabel("Speed").selectOption("slow");
  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Flip 100" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.locator("#live")).toContainText("Paused");
  await page.waitForTimeout(200);
  let log = await spokenLog(page);
  expectPhrase(log, /Paused/, "pause announcement");
  expect(spokenText(log)).not.toMatch(/Status:\s*\./);

  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#live")).toContainText("Resumed");
  await page.waitForTimeout(200);
  log = await spokenLog(page);
  expectPhrase(log, /Resumed/, "resume announcement");
  expect(spokenText(log)).not.toMatch(/Status:\s*\./);
});

test("opening a version 1 project is spoken", async ({ page }) => {
  await page.goto("/");
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Open project file").setInputFiles("tests/fixtures/project-v1.bwproj.json");
  await expect(page.getByRole("status")).toContainText("Opened project");
  await page.waitForTimeout(200);
  const log = await spokenLog(page);
  expectPhrase(log, /Opened project/, "project open announcement");
});

test("coin flips announce the observed and theoretical percent", async ({ page }) => {
  await page.goto("/");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Coin Flips" }).click();
  await page.getByLabel("Number of trials").fill("10");
  await page.getByLabel("Seed (optional)").fill("5");
  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Run" }).click();
  await expect(page.getByRole("status")).toContainText("10 trials added");
  await page.waitForTimeout(200);
  const log = await spokenLog(page);
  expectPhrase(log, /10 trials added/, "coin flip announcement");
  expectPhrase(log, /theoretical 50 percent/, "theoretical heads percent");
});

test("survey builder labels and errors are spoken", async ({ page }) => {
  await page.goto("/");
  await startVirtualScreenReader(page);
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await expect(page.getByRole("tab", { name: "Survey builder" })).toBeVisible();
  const log = await speakThrough(page, 180);
  expectPhrase(log, /Survey id/, "survey id label");
  expectPhrase(log, /Survey title/, "survey title label");
  expectPhrase(log, /Question label/, "question label");

  await page.getByLabel("Survey title").fill("");
  await clearSpokenLog(page);
  await page.getByRole("button", { name: "Export survey definition" }).click();
  await expect(page.getByRole("alert")).toContainText("Survey title");
  await expect(page.getByLabel("Survey title")).toBeFocused();
  await page.waitForTimeout(200);
  const after = await spokenLog(page);
  expectPhrase(after, /missing required fields: Survey title/, "survey validation names the missing field");
});
