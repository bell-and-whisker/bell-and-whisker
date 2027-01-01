import { expect, type Page } from "@playwright/test";
import { heard, writeTranscript } from "./transcript";

export interface SpokenReader {
  navigateToWebContent: () => Promise<void>;
  next: () => Promise<void>;
  spokenPhraseLog: () => Promise<string[]>;
  capture: <T>(action: () => Promise<T> | T, options?: { capture?: true }) => Promise<{ spokenPhrase: string; result: T }>;
}

async function collect(reader: SpokenReader, steps: number): Promise<string[]> {
  for (let i = 0; i < steps; i++) await reader.next();
  return reader.spokenPhraseLog();
}

async function remember(reader: SpokenReader, phrases: string[], action: () => Promise<unknown>) {
  const capture = await reader.capture(action, { capture: true });
  if (capture.spokenPhrase) phrases.push(capture.spokenPhrase);
  return capture.spokenPhrase;
}

export async function flowDatasetAndGrid(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("grid")).toBeVisible();
    await expect(page.locator(".live")).toContainText(/Loaded Intro Stats - Weekday Sleep Hours/);
    await reader.navigateToWebContent();
    phrases.push(...(await collect(reader, 18)));
    expect(heard(phrases, /Weekday Sleep Hours|Loaded|Bell and Whisker/i)).toBeTruthy();

    const cell = await remember(reader, phrases, () => page.locator('[data-r="0"][data-c="0"]').focus());
    phrases.push(cell);
    expect(heard(phrases, /Sleep/i)).toBeTruthy();
    expect(heard(phrases, /row 1/i)).toBeTruthy();
    expect(heard(phrases, /\b5\b|five/i)).toBeTruthy();

    await remember(reader, phrases, () => page.keyboard.press("ArrowDown"));
    expect(heard(phrases, /row 2/i)).toBeTruthy();
    expect(heard(phrases, /\b10\b|ten/i)).toBeTruthy();

    await remember(reader, phrases, () => page.keyboard.press("Shift+ArrowDown"));
    expect(heard(phrases, /select/i)).toBeTruthy();
  } finally {
    writeTranscript("dataset-and-grid", phrases);
  }
}

export async function flowMenusAndDialog(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
    await reader.navigateToWebContent();
    for (const name of ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"]) {
      await remember(reader, phrases, () => page.getByRole("button", { name, exact: true }).click());
      await expect(page.getByRole("menu", { name })).toBeVisible();
      await reader.next();
      phrases.push(...(await reader.spokenPhraseLog()).slice(-1));
      await page.keyboard.press("Escape");
    }
    await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Describe", exact: true }).click();
      await page.getByRole("menuitem", { name: "Summary Measures" }).click();
    });
    await expect(page.getByRole("dialog", { name: "Summary Measures" })).toBeVisible();
    expect(heard(phrases, /Describe|Summary Measures|menu/i)).toBeTruthy();
    await page.keyboard.press("Escape");
  } finally {
    writeTranscript("menus-and-dialog", phrases);
  }
}

export async function flowDescribe(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/?dataset=weekday-sleep-hours");
    await reader.navigateToWebContent();
    await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Describe", exact: true }).click();
      await page.getByRole("menuitem", { name: "Summary Measures" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    });
    await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
    expect(heard(phrases, /Summary Measures computed|Summary measures for Sleep/i)).toBeTruthy();
    await page.getByRole("img", { name: /Histogram of/ }).scrollIntoViewIfNeeded();
    for (let i = 0; i < 120 && !heard(phrases, /Histogram of/i); i++) {
      await reader.next();
      const latest = await reader.spokenPhraseLog();
      if (latest.length) phrases.push(latest[latest.length - 1]);
    }
    expect(heard(phrases, /Histogram of/i)).toBeTruthy();
    expect(phrases.join("\n")).not.toMatch(/NaN|Infinity/);
  } finally {
    writeTranscript("describe-summary-histogram", phrases);
  }
}

export async function flowProbability(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/");
    await reader.navigateToWebContent();
    await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Probability", exact: true }).click();
      await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
    });
    const before = await remember(reader, phrases, () => page.getByLabel("Area", { exact: true }).selectOption("left-strict"));
    expect(before).not.toMatch(/0\.3770|P\(X < 5\)/);
    await remember(reader, phrases, () => page.locator("#main").getByRole("button", { name: "Compute" }).click());
    await expect(page.getByRole("status").filter({ hasText: "P(X < 5) = 0.3770" })).toBeVisible();
    expect(heard(phrases, /0\.3770|P\(X < 5\)|P of X less than 5/i)).toBeTruthy();
  } finally {
    writeTranscript("probability-calculator", phrases);
  }
}

export async function flowInference(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("grid")).toBeVisible();
    await reader.navigateToWebContent();
    await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Inference", exact: true }).click();
      await page.getByRole("menuitem", { name: "One Mean" }).click();
      await page.getByLabel("Null value").fill("8");
      await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    });
    await expect(page.locator(".live")).toContainText(/so we (do not )?reject/);
    expect(heard(phrases, /reject|P-value|P value|One Mean computed/i)).toBeTruthy();
  } finally {
    writeTranscript("inference-decision", phrases);
  }
}

export async function flowSimulation(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/simulations/01-law-of-large-numbers.html");
    await reader.navigateToWebContent();
    await page.getByLabel("Speed").selectOption("slow");
    await remember(reader, phrases, () => page.getByRole("button", { name: "Flip 100" }).click());
    await remember(reader, phrases, () => page.getByRole("button", { name: "Pause" }).click());
    await expect(page.locator("#live")).toContainText("Paused.");
    await remember(reader, phrases, () => page.getByRole("button", { name: "Resume" }).click());
    await expect(page.locator("#live")).toContainText("Resumed.");
    expect(heard(phrases, /Paused|Resumed/i)).toBeTruthy();
  } finally {
    writeTranscript("simulation-pause-resume", phrases);
  }
}

export async function flowSurvey(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/");
    await reader.navigateToWebContent();
    await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Workspace", exact: true }).click();
      await page.getByRole("menuitem", { name: "Survey Builder & Merger" }).click();
    });
    await expect(page.getByLabel("Survey id")).toBeVisible();
    phrases.push(...(await collect(reader, 20)));
    await page.getByLabel("Survey title").fill("");
    await remember(reader, phrases, () => page.getByRole("button", { name: "Export survey definition" }).click());
    await expect(page.getByRole("alert")).toBeVisible();
    expect(heard(phrases, /Survey id|Survey title|missing required fields/i)).toBeTruthy();
  } finally {
    writeTranscript("survey-builder", phrases);
  }
}
