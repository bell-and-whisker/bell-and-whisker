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

function joined(phrases: string[]): string {
  return phrases.join("\n");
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
    expect(joined(phrases)).not.toMatch(/ui-v\s*1/i);
    expect(joined(phrases)).toMatch(/15 rows, 1 column/i);
    expect(joined(phrases)).not.toMatch(/rows times/i);

    const cell = await remember(reader, phrases, () => page.locator('[data-r="0"][data-c="0"]').focus());
    phrases.push(cell);
    expect(heard(phrases, /Sleep/i)).toBeTruthy();
    expect(heard(phrases, /row 1/i)).toBeTruthy();
    expect(heard(phrases, /case 1/i)).toBeTruthy();
    expect(heard(phrases, /\b5\b|five/i)).toBeTruthy();
    expect(cell).not.toMatch(/row 2/i);
    expect(joined(phrases)).not.toMatch(/number, column 1/i);
    const gridLabel = "Use arrow keys to move, Enter to edit, and paste to insert values";
    expect(cell.split(gridLabel).length - 1).toBeLessThanOrEqual(1);

    const down = await remember(reader, phrases, () => page.keyboard.press("ArrowDown"));
    expect(down || joined(phrases)).toMatch(/row 2/i);
    expect(heard(phrases, /\b10\b|ten/i)).toBeTruthy();

    const range = await remember(reader, phrases, () => page.keyboard.press("Shift+ArrowDown"));
    expect(heard(phrases, /select/i)).toBeTruthy();
    expect(range || joined(phrases)).not.toMatch(/rows 2 to 3\.\./);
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
      const spoken = (await reader.spokenPhraseLog()).slice(-1).join(" ");
      phrases.push(spoken);
      const firstItem = page.getByRole("menu", { name }).getByRole("menuitem").first();
      const itemName = (await firstItem.innerText()).replace(/\s+/g, " ").trim();
      if (spoken.includes(itemName)) {
        expect(spoken.split(itemName).length - 1, `${name} menu item should be announced once`).toBe(1);
      }
      await page.keyboard.press("Escape");
    }
    const opened = await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Describe", exact: true }).click();
      await page.getByRole("menuitem", { name: "Summary Measures" }).click();
    });
    await expect(page.getByRole("dialog", { name: "Summary Measures" })).toBeVisible();
    await expect(page.locator("#one-col")).toBeFocused();
    expect(heard(phrases, /Describe|Summary Measures|menu/i)).toBeTruthy();
    expect(opened).not.toMatch(/\bblank\b/i);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeFocused();
  } finally {
    writeTranscript("menus-and-dialog", phrases);
  }
}

export async function flowDescribe(page: Page, reader: SpokenReader) {
  const phrases: string[] = [];
  try {
    await page.goto("/?dataset=weekday-sleep-hours");
    await reader.navigateToWebContent();
    const computed = await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Describe", exact: true }).click();
      await page.getByRole("menuitem", { name: "Summary Measures" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
      await expect(page.locator(".live")).toContainText(/Summary Measures computed/);
      await expect(page.locator("#results-h")).toBeFocused();
    });
    await expect(page.getByRole("table", { name: /Summary measures for Sleep/ })).toBeVisible();
    await expect(page.locator("#results-h")).toBeFocused();
    expect(heard(phrases, /Summary Measures computed|Summary measures for Sleep/i)).toBeTruthy();
    expect(computed).toMatch(/Summary Measures, heading, level 2[\s\S]*Status: Summary Measures computed/);
    expect(computed).not.toMatch(/computed\.\./);
    await page.getByRole("group", { name: /Histogram of/ }).scrollIntoViewIfNeeded();
    for (let i = 0; i < 120 && !heard(phrases, /Tallest bar is/i); i++) {
      await reader.next();
      const latest = await reader.spokenPhraseLog();
      if (latest.length) phrases.push(latest[latest.length - 1]);
    }
    expect(heard(phrases, /Histogram of/i)).toBeTruthy();
    expect(heard(phrases, /Bars show frequency/i)).toBeTruthy();
    expect(heard(phrases, /Tallest bar is \d+/i)).toBeTruthy();
    expect(joined(phrases)).not.toMatch(/Bar height is\s*$/m);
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
    await remember(reader, phrases, async () => {
      await page.getByLabel("x", { exact: true }).fill("4");
      await expect(page.getByRole("status").filter({ hasText: "P(X ≤ 4) = 0.3770" })).toBeVisible();
    });
    const after = await remember(reader, phrases, () => page.locator("#main").getByRole("button", { name: "Compute" }).click());
    await expect(page.getByRole("status").filter({ hasText: "P(X ≤ 4) = 0.3770" })).toBeVisible();
    await expect(page.locator("#results-h")).toBeFocused();
    expect(after || joined(phrases)).toMatch(/P of X less than or equal to 4 equals 0\.3770/i);
    expect(joined(phrases)).not.toMatch(/P\(X less 4\)/i);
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
    const computed = await remember(reader, phrases, async () => {
      await page.getByRole("button", { name: "Inference", exact: true }).click();
      await page.getByRole("menuitem", { name: "One Mean" }).click();
      await page.getByLabel("Null value").fill("8");
      await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
      await expect(page.locator(".live")).toContainText(/so we (do not )?reject/);
      await expect(page.locator("#results-h")).toBeFocused();
    });
    await expect(page.locator(".live")).toContainText(/so we (do not )?reject/);
    await expect(page.locator("#results-h")).toBeFocused();
    expect(heard(phrases, /reject|P-value|P value|One Mean computed/i)).toBeTruthy();
    expect(computed).toMatch(/One Mean, heading, level 2[\s\S]*Status: One Mean computed[\s\S]*H-naught/i);
    expect(computed).not.toMatch(/subscript 0/i);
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
    const paused = await remember(reader, phrases, () => page.getByRole("button", { name: "Pause" }).click());
    await expect(page.locator("#live")).toContainText("Paused");
    const resumed = await remember(reader, phrases, () => page.getByRole("button", { name: "Resume" }).click());
    await expect(page.locator("#live")).toContainText("Resumed");
    expect(heard(phrases, /Paused|Resumed/i)).toBeTruthy();
    expect(`${paused}\n${resumed}\n${joined(phrases)}`).not.toMatch(/Status:\s*\./);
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
      await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
    });
    await expect(page.getByLabel("Survey id")).toBeVisible();
    phrases.push(...(await collect(reader, 20)));
    await page.getByLabel("Survey title").fill("");
    const failed = await remember(reader, phrases, () => page.getByRole("button", { name: "Export survey definition" }).click());
    await expect(page.getByRole("alert")).toContainText("Survey title");
    await expect(page.getByLabel("Survey title")).toBeFocused();
    expect(failed || joined(phrases)).toMatch(/Survey title/i);
    expect(joined(phrases)).toMatch(/missing required fields/i);
  } finally {
    writeTranscript("survey-builder", phrases);
  }
}
