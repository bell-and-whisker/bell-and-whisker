import { test, expect } from "@playwright/test";
import { PROCEDURES, gotoDataset } from "./helpers/app";

const TABLE_PROCEDURES = PROCEDURES.filter((p) => p.hasTable);

test.describe("Above-the-fold check at 1366x768 (Chromebook target)", () => {
  test.use({ viewport: { width: 1366, height: 768 } });

  for (const proc of TABLE_PROCEDURES) {
    test(`${proc.label}: first results table bounding box inside 1366x768 viewport`, async ({ page }) => {
      if (proc.id === "correlation-regression") {
        test.fail(true, "R2-09: Correlation & Linear Fit plots push results table below the 768px fold");
      }
      await gotoDataset(page, proc.dataset);
      await proc.run(page);

      // Find the first results table (excluding the data grid which uses role="grid")
      const table = page.locator("table").first();
      await expect(table, `${proc.label}: results table visible`).toBeVisible();
      const box = await table.boundingBox();
      expect(box, `${proc.label}: table bounding box exists`).not.toBeNull();

      // Vertical above-the-fold check: entire first results table inside [0, 768]
      expect(box!.y, `${proc.label}: table top >= 0`).toBeGreaterThanOrEqual(0);
      expect(
        box!.y + box!.height,
        `${proc.label}: table bottom (${box!.y + box!.height}, top=${box!.y}, h=${box!.height}) <= 768`,
      ).toBeLessThanOrEqual(768);

      // Horizontal check on visible wrapper (or table itself if unwrapped)
      const wrap = table.locator("xpath=ancestor::div[contains(@class,'tablewrap')]").first();
      const hBox = (await wrap.count()) ? await wrap.boundingBox() : box;
      expect(hBox, `${proc.label}: table container bounding box exists`).not.toBeNull();
      expect(hBox!.x, `${proc.label}: table left >= 0`).toBeGreaterThanOrEqual(0);
      expect(
        hBox!.x + hBox!.width,
        `${proc.label}: table container right (${hBox!.x + hBox!.width}) <= 1366`,
      ).toBeLessThanOrEqual(1366);
    });
  }
});
