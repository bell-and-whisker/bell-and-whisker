import { expect, type Page } from "@playwright/test";
import { heard, writeTranscript } from "./transcript";

export interface SpokenReader {
  navigateToWebContent: () => Promise<void>;
  next: () => Promise<void>;
  spokenPhraseLog: () => Promise<string[]>;
  clearSpokenPhraseLog?: () => Promise<void>;
  perform?: (command: unknown) => Promise<void>;
}

async function collect(reader: SpokenReader, steps: number): Promise<string[]> {
  for (let i = 0; i < steps; i++) await reader.next();
  return reader.spokenPhraseLog();
}

async function record(flow: string, reader: SpokenReader, extra: string[] = []) {
  const phrases = [...(await reader.spokenPhraseLog()), ...extra];
  writeTranscript(flow, phrases);
  return phrases;
}

export async function flowDatasetAndGrid(page: Page, reader: SpokenReader) {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(page.locator(".live")).toContainText(/Loaded Intro Stats - Weekday Sleep Hours/);
  await reader.navigateToWebContent();
  let phrases = await collect(reader, 18);
  expect(heard(phrases, /Weekday Sleep Hours|Loaded|Bell and Whisker/i)).toBeTruthy();

  await page.locator('[data-r="0"][data-c="0"]').focus();
  await page.waitForTimeout(400);
  phrases = await reader.spokenPhraseLog();
  expect(heard(phrases, /Sleep/i)).toBeTruthy();
  expect(heard(phrases, /row 1|1/i)).toBeTruthy();
  expect(heard(phrases, /\b5\b/)).toBeTruthy();

  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(400);
  phrases = await reader.spokenPhraseLog();
  expect(heard(phrases, /row 2|10/i)).toBeTruthy();

  await page.keyboard.press("Shift+ArrowDown");
  await page.waitForTimeout(400);
  phrases = await record("dataset-and-grid", reader);
  expect(heard(phrases, /select/i)).toBeTruthy();
}

export async function flowMenusAndDialog(page: Page, reader: SpokenReader) {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await reader.navigateToWebContent();
  for (const name of ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("menu", { name })).toBeVisible();
    await reader.next();
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await expect(page.getByRole("dialog", { name: "Summary Measures" })).toBeVisible();
  await page.waitForTimeout(400);
  const phrases = await record("menus-and-dialog", reader);
  expect(heard(phrases, /Describe|Summary Measures|menu/i)).toBeTruthy();
  await page.keyboard.press("Escape");
}

export async function flowDescribe(page: Page, reader: SpokenReader) {
  await page.goto("/?dataset=weekday-sleep-hours");
  await reader.navigateToWebContent();
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
  await page.waitForTimeout(500);
  let phrases = await reader.spokenPhraseLog();
  expect(heard(phrases, /Summary Measures computed|Summary measures for Sleep/i)).toBeTruthy();
  phrases = await collect(reader, 40);
  phrases = await record("describe-summary-histogram", reader);
  expect(heard(phrases, /Histogram of/i)).toBeTruthy();
  expect(phrases.join("\n")).not.toMatch(/NaN|Infinity/);
}

export async function flowProbability(page: Page, reader: SpokenReader) {
  await page.goto("/");
  await reader.navigateToWebContent();
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await page.getByLabel("Area", { exact: true }).selectOption("left-strict");
  await page.waitForTimeout(300);
  let phrases = await reader.spokenPhraseLog();
  expect(heard(phrases, /P\(X < 5\) = 0\.3770/)).toBeFalsy();
  await page.locator("#main").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("status").filter({ hasText: "P(X < 5) = 0.3770" })).toBeVisible();
  await page.waitForTimeout(500);
  phrases = await record("probability-calculator", reader);
  expect(heard(phrases, /0\.3770|P\(X < 5\)/)).toBeTruthy();
}

export async function flowInference(page: Page, reader: SpokenReader) {
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  await reader.navigateToWebContent();
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByLabel("Null value").fill("8");
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.locator(".live")).toContainText(/so we (do not )?reject/);
  await page.waitForTimeout(500);
  const phrases = await record("inference-decision", reader);
  expect(heard(phrases, /reject|P-value|One Mean computed/i)).toBeTruthy();
}

export async function flowSimulation(page: Page, reader: SpokenReader) {
  await page.goto("/simulations/01-law-of-large-numbers.html");
  await reader.navigateToWebContent();
  await page.getByLabel("Speed").selectOption("slow");
  await page.getByRole("button", { name: "Flip 100" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.locator("#live")).toContainText("Paused.");
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#live")).toContainText("Resumed.");
  await page.waitForTimeout(400);
  const phrases = await record("simulation-pause-resume", reader);
  expect(heard(phrases, /Paused|Resumed|Pause|Resume/i)).toBeTruthy();
}

export async function flowSurvey(page: Page, reader: SpokenReader) {
  await page.goto("/");
  await reader.navigateToWebContent();
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger" }).click();
  await expect(page.getByLabel("Survey id")).toBeVisible();
  await page.getByLabel("Survey title").fill("");
  await page.getByRole("button", { name: "Export survey definition" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.waitForTimeout(400);
  const phrases = await collect(reader, 25);
  await record("survey-builder", reader);
  expect(heard(phrases, /Survey id|Survey title|missing required fields|alert/i)).toBeTruthy();
}
