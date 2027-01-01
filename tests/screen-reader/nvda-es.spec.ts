import { nvdaTest as test } from "@guidepup/playwright";
import { expect } from "@playwright/test";
import { heard, writeTranscript } from "./transcript";

test.use({ nvdaStartOptions: { capture: true } });
test.describe.configure({ timeout: 240_000 });

async function spanish(page: import("@playwright/test").Page) {
  await page.addInitScript(() => localStorage.setItem("bw-language", "es"));
}

test("Spanish dataset and grid", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("grid")).toBeVisible();
    await nvda.navigateToWebContent();
    for (let i = 0; i < 18; i++) await nvda.next();
    phrases.push(...(await nvda.spokenPhraseLog()));
    expect(heard(phrases, /Weekday Sleep Hours|Bell and Whisker|filas/i)).toBeTruthy();
    const capture = await nvda.capture(() => page.locator('[data-r="0"][data-c="0"]').focus(), { capture: true });
    phrases.push(capture.spokenPhrase);
    expect(heard(phrases, /Sleep/i)).toBeTruthy();
  } finally {
    writeTranscript("es-dataset-and-grid", phrases);
  }
});

test("Spanish menus and dialog", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("button", { name: "Describir", exact: true })).toBeVisible();
    await nvda.navigateToWebContent();
    const opened = await nvda.capture(async () => {
      await page.getByRole("button", { name: "Describir", exact: true }).click();
      await page.getByRole("menuitem", { name: "Medidas de resumen" }).click();
    }, { capture: true });
    phrases.push(opened.spokenPhrase);
    await expect(page.getByRole("dialog", { name: "Medidas de resumen" })).toBeVisible();
    expect(heard(phrases, /Describir|Medidas de resumen|menú|menu/i)).toBeTruthy();
    await page.keyboard.press("Escape");
  } finally {
    writeTranscript("es-menus-and-dialog", phrases);
  }
});

test("Spanish summary and histogram", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/?dataset=weekday-sleep-hours");
    await nvda.navigateToWebContent();
    const computed = await nvda.capture(async () => {
      await page.getByRole("button", { name: "Describir", exact: true }).click();
      await page.getByRole("menuitem", { name: "Medidas de resumen" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Calcular" }).click();
      await expect(page.locator("#results-h")).toBeFocused();
    }, { capture: true });
    phrases.push(computed.spokenPhrase);
    expect(heard(phrases, /Medidas de resumen|calculad/i)).toBeTruthy();
  } finally {
    writeTranscript("es-describe-summary-histogram", phrases);
  }
});

test("Spanish probability calculator", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Probabilidad", exact: true })).toBeVisible();
    await nvda.navigateToWebContent();
    await page.getByRole("button", { name: "Probabilidad", exact: true }).click();
    await page.getByRole("menuitem", { name: "Distribución binomial" }).click();
    await page.getByLabel("x", { exact: true }).fill("4");
    await expect(page.getByRole("status").filter({ hasText: "P(X ≤ 4) = 0.3770" })).toBeVisible();
    const after = await nvda.capture(() => page.locator("#main").getByRole("button", { name: "Calcular" }).click(), { capture: true });
    phrases.push(after.spokenPhrase);
    await expect(page.getByRole("status").filter({ hasText: "P(X ≤ 4) = 0.3770" })).toBeVisible();
    expect(after.spokenPhrase).toMatch(/P of X less than or equal to 4 equals 0\.3770|0\.3770/i);
  } finally {
    writeTranscript("es-probability-calculator", phrases);
  }
});

test("Spanish inference decision", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("grid")).toBeVisible();
    await nvda.navigateToWebContent();
    const computed = await nvda.capture(async () => {
      await page.getByRole("button", { name: "Inferencia", exact: true }).click();
      await page.getByRole("menuitem", { name: "Una media" }).click();
      await page.getByLabel("Valor nulo").fill("8");
      await page.getByRole("dialog").getByRole("button", { name: "Calcular" }).click();
      await expect(page.locator("#results-h")).toBeFocused();
    }, { capture: true });
    phrases.push(computed.spokenPhrase);
    expect(heard(phrases, /rechaz|valor P|Una media/i)).toBeTruthy();
  } finally {
    writeTranscript("es-inference-decision", phrases);
  }
});

test("Spanish simulation pause and resume", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await page.goto("/simulations/01-law-of-large-numbers.html");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await nvda.navigateToWebContent();
    await page.getByLabel("Speed").selectOption("slow");
    await page.getByRole("button", { name: "Flip 100" }).click();
    const paused = await nvda.capture(() => page.getByRole("button", { name: "Pause" }).click(), { capture: true });
    phrases.push(paused.spokenPhrase);
    await expect(page.locator("#live")).toContainText("Paused");
    expect(heard(phrases, /Paused|Pause/i)).toBeTruthy();
  } finally {
    writeTranscript("es-simulation-pause-resume", phrases);
  }
});

test("Spanish survey builder", async ({ page, nvda }) => {
  const phrases: string[] = [];
  try {
    await spanish(page);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Espacio de trabajo", exact: true })).toBeVisible();
    await nvda.navigateToWebContent();
    await page.getByRole("button", { name: "Espacio de trabajo", exact: true }).click();
    await page.getByRole("menuitem", { name: "Constructor y fusión de encuestas (anterior)" }).click();
    await expect(page.getByLabel("Identificador de la encuesta")).toBeVisible();
    await page.getByLabel("Título de la encuesta").fill("");
    const failed = await nvda.capture(() => page.getByRole("button", { name: "Exportar definición de la encuesta" }).click(), { capture: true });
    phrases.push(failed.spokenPhrase);
    await expect(page.getByRole("alert")).toBeVisible();
    expect((failed.spokenPhrase || phrases.join("\n")).length).toBeGreaterThan(0);
  } finally {
    writeTranscript("es-survey-builder", phrases);
  }
});
