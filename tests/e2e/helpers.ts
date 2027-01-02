import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectNoAxeViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
  expect(summary, `${label} axe violations`).toEqual([]);
}

export async function expectNoPageOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - doc.clientWidth;
  });
  expect(overflow, "page-level horizontal overflow").toBeLessThanOrEqual(1);
}

export async function assertChartA11y(page: Page) {
  const charts = page.locator("svg.chart");
  const n = await charts.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const svg = charts.nth(i);
    const title = svg.locator(":scope > title");
    const desc = svg.locator(":scope > desc");
    await expect(title).toHaveCount(1);
    await expect(desc).toHaveCount(1);
    expect((await title.textContent())?.trim().length).toBeGreaterThan(0);
    expect((await desc.textContent())?.trim().length).toBeGreaterThan(0);
    const labelled = await svg.getAttribute("aria-labelledby");
    expect(labelled).toBeTruthy();
    const marks = svg.locator("[data-tip]");
    const markCount = await marks.count();
    if (markCount > 0) {
      await expect(marks.first()).toHaveAttribute("aria-label", /.+/);
    }
  }
  const tableToggle = page.getByRole("button", { name: /data table|tabla de datos/i });
  if (await tableToggle.count()) {
    const label = await tableToggle.first().innerText();
    if (/Show data table|View data table|Mostrar tabla|Ver tabla/.test(label)) await tableToggle.first().click();
  }
  await expect(page.locator("table caption").first()).toBeVisible();
}
