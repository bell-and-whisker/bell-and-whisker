import { test, expect } from "@playwright/test";
import { expectNoPageOverflow } from "./helpers";

test("320 px reflow keeps controls usable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/?dataset=capital-bikeshare-rides");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoPageOverflow(page);
  await page.getByRole("tab", { name: "Analyze" }).click();
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await expectNoPageOverflow(page);
});

test("200 percent zoom equivalent does not clip the shell", async ({ page }) => {
  // 640 CSS px at 200% zoom is the 1280 px layout halved; check the narrower case.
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
});
