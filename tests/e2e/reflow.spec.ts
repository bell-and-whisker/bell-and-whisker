import { test, expect, type Page } from "@playwright/test";
import { expectNoPageOverflow } from "./helpers";
import { LOCALES, UI, useLocale } from "./locale";

async function clippedOrOverlapping(page: Page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, label, h1, h2, h3, .menu-bar button, [role='tab']")]
      .filter((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return style.visibility !== "hidden" && style.display !== "none" && rect.width > 0 && rect.height > 0;
      });
    const clipped = nodes.filter((el) => el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
      .map((el) => (el.textContent || "").trim())
      .filter(Boolean);
    const boxes = nodes.map((el) => ({ text: (el.textContent || "").trim(), rect: el.getBoundingClientRect() }));
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!.rect;
        const b = boxes[j]!.rect;
        const overlap = a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        if (overlap && boxes[i]!.text && boxes[j]!.text) overlaps.push(`${boxes[i]!.text} / ${boxes[j]!.text}`);
      }
    }
    return { clipped, overlaps };
  });
}

for (const locale of LOCALES) {
  test.describe(`reflow (${locale})`, () => {
    test.beforeEach(async ({ page }) => {
      await useLocale(page, locale);
    });

    test("320 px reflow keeps controls usable", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto("/?dataset=nhts-trips");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoPageOverflow(page);
      await page.getByRole("tab", { name: UI.analyze }).click();
      await expect(page.getByRole("button", { name: UI.describe })).toBeVisible();
      await expectNoPageOverflow(page);
      const layout = await clippedOrOverlapping(page);
      expect(layout.clipped, "clipped labels at 320px").toEqual([]);
      expect(layout.overlaps, "overlapping labels at 320px").toEqual([]);
    });

    test("200 percent zoom equivalent does not clip the shell", async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 800 });
      await page.goto("/?dataset=state-education-and-income");
      await expect(page.getByRole("grid")).toBeVisible();
      await expectNoPageOverflow(page);
      const clipped = await page.evaluate(() => {
        const h1 = document.querySelector("h1");
        if (!h1) return true;
        const r = h1.getBoundingClientRect();
        return r.width < 40 || r.height < 10;
      });
      expect(clipped).toBe(false);
      const layout = await clippedOrOverlapping(page);
      expect(layout.clipped, "clipped labels at 200% zoom").toEqual([]);
      expect(layout.overlaps, "overlapping labels at 200% zoom").toEqual([]);
    });
  });
}
