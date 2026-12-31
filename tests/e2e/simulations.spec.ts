import { test, expect } from "@playwright/test";
import { expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

const PAGES = [
  "index.html",
  "01-law-of-large-numbers.html",
  "02-population-grid-sampling.html",
  "03-central-limit-theorem.html",
  "04-confidence-intervals.html",
  "05-randomization-hypothesis-test.html",
  "06-correlation-and-outliers.html",
  "07-formula-balance-scale.html",
  "08-variable-sorter-question-builder.html",
  "09-graph-builder-bin-width.html",
  "10-mean-median-balance-point.html",
  "11-distribution-builder-expected-value.html",
  "12-chi-square-mosaic-contributions.html",
  "13-anova-between-within-variation.html",
];

for (const file of PAGES) {
  test(`${file} passes axe, keyboard back-link, and 320 px reflow`, async ({ page }) => {
    await page.goto(`/simulations/${file}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const back = page.getByRole("link", { name: "Back to Bell and Whisker" });
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("href", "../");
    await expectNoAxeViolations(page, file);

    await page.keyboard.press("Tab");
    let reached = false;
    for (let i = 0; i < 12; i++) {
      if (await back.evaluate((el) => el === document.activeElement)) {
        reached = true;
        break;
      }
      await page.keyboard.press("Tab");
    }
    expect(reached, `${file} back link is reachable by Tab`).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(`/simulations/${file}`);
    await expectNoPageOverflow(page);
    await expectNoAxeViolations(page, `${file} 320`);
  });
}
