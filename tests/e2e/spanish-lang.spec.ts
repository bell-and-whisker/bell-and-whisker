import { test, expect, type Page } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";

const ENGLISH_UI = [
  "Skip to main content",
  "Presentation mode",
  "Theme: Office",
  "Theme: Club",
  "Workspace",
  "Describe",
  "Relationships",
  "Inference",
  "Probability",
  "Simulate",
  "Course sets",
  "Drop a CSV or Canvas survey file on the grid.",
  "Quick summary",
  "Compute",
  "Cancel",
  "Column",
  "Null value",
  "With data",
  "With summary",
  "Conditions",
  "Interpretation",
  "Copy alt text",
  "View data table",
  "Hide data table",
  "Add row",
  "Add column",
  "Rename column",
  "Ready. Open a course dataset or import a CSV.",
];

async function unmarkedEnglish(page: Page) {
  return page.evaluate((catalog) => {
    const problems: string[] = [];
    const marked = (node: Node | null) => {
      let el = node instanceof Element ? node : node?.parentElement ?? null;
      while (el) {
        if (el.getAttribute("lang") === "en") return true;
        el = el.parentElement;
      }
      return false;
    };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent?.replace(/\s+/g, " ").trim() ?? "";
      if (!catalog.includes(text)) continue;
      if (!marked(walker.currentNode)) problems.push(text);
    }
    for (const el of document.querySelectorAll("[aria-label], [placeholder], button, label, h1, h2, h3, a")) {
      const name = (el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim();
      if (name && catalog.includes(name) && !marked(el)) problems.push(`name:${name}`);
    }
    return [...new Set(problems)];
  }, ENGLISH_UI);
}

test("Spanish mode marks any remaining English UI with lang=en", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("button", { name: "Describir", exact: true })).toBeVisible();
  expect(await unmarkedEnglish(page)).toEqual([]);

  await page.getByRole("button", { name: "Describir", exact: true }).click();
  for (const item of await page.getByRole("menuitem").all()) {
    const text = (await item.innerText()).trim();
    if (ENGLISH_UI.includes(text)) {
      const lang = await item.evaluate((el) => el.closest("[lang='en']")?.getAttribute("lang") ?? el.getAttribute("lang"));
      expect(lang, text).toBe("en");
    }
  }
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Inferencia", exact: true }).click();
  await page.getByRole("menuitem", { name: "Una media" }).click();
  await expect(page.getByRole("dialog", { name: "Una media" })).toBeVisible();
  await expect(page.getByLabel("Valor nulo")).toBeVisible();
  expect(await unmarkedEnglish(page)).toEqual([]);
  await page.getByLabel("Con resumen").check();
  await page.getByLabel("Tamaño de muestra").fill("15");
  await page.getByLabel("Media muestral").fill("7.9");
  await page.getByLabel("Desviación estándar muestral").fill("1.82");
  await page.getByLabel("Valor nulo").fill("7.9");
  await expect(page.locator("#null-match-warn")).toContainText("mismo que la media");
  await page.getByRole("button", { name: "Calcular" }).click();
  await expect(page.getByRole("heading", { name: "Condiciones" })).toBeVisible();
  expect(await unmarkedEnglish(page)).toEqual([]);
  await expectNoAxeViolations(page, "Spanish one mean conditions");

  await page.getByRole("button", { name: "Describir", exact: true }).click();
  await page.getByRole("menuitem", { name: "Histograma" }).click();
  await page.getByRole("button", { name: "Calcular" }).click();
  await expect(page.locator('svg.chart')).toBeVisible();
  await expect(page.getByRole("button", { name: "Copiar texto alternativo" })).toBeVisible();
  expect(await unmarkedEnglish(page)).toEqual([]);
  await expectNoAxeViolations(page, "Spanish histogram");
});
