import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("coin, dice, and card simulators write columns and pass axe", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Coin Flips" }).click();
  const dialog = page.getByRole("dialog", { name: "Coin Flips" });
  await dialog.getByLabel("Number of trials").fill("20");
  await dialog.getByLabel("Seed (optional)").fill("2027");
  await dialog.getByRole("button", { name: "Run" }).click();
  await expect(page.getByRole("status")).toContainText("20 trials added");
  await expect(page.getByRole("status")).toContainText("theoretical 50 percent");
  await expect(page.getByText("Seed 2027")).toBeVisible();
  await expect(page.locator(".header-row .colhead", { hasText: /^heads$/ })).toBeVisible();
  await expectNoAxeViolations(page, "coin flips");

  await page.getByRole("button", { name: "Run Again" }).click();
  await expect(page.getByRole("status")).toContainText("20 trials added");
  await expect(page.getByRole("grid")).toHaveAttribute("aria-rowcount", "40");

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Dice Rolls" }).click();
  await page.getByRole("dialog", { name: "Dice Rolls" }).getByLabel("Seed (optional)").fill("11");
  await page.getByRole("dialog", { name: "Dice Rolls" }).getByLabel("Number of trials").fill("12");
  await page.getByRole("dialog", { name: "Dice Rolls" }).getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^sum$/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Card Draws" }).click();
  const cards = page.getByRole("dialog", { name: "Card Draws" });
  await cards.getByLabel("Cards per draw").fill("5");
  await cards.getByLabel("Number of trials").fill("8");
  await cards.getByLabel("Seed (optional)").fill("7");
  await cards.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^pair$/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: /^card_1, .+, (ace|two|three|four|five|six|seven|eight|nine|ten|jack|queen|king) of / }).first()).toBeVisible();
  await expectNoAxeViolations(page, "card draws");
});
