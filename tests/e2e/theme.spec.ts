import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("theme switcher defaults to Office and remembers Club", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "office");
  await expect(page.getByRole("button", { name: "Theme: Office" })).toBeVisible();
  await expectNoAxeViolations(page, "office theme");

  await page.getByRole("button", { name: "Theme: Office" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "club");
  await expect(page.getByRole("button", { name: "Theme: Club" })).toBeVisible();
  await expectNoAxeViolations(page, "club theme");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "club");
  await page.getByRole("button", { name: "Theme: Club" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "office");
});
