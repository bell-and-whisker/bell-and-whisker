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

test("each Simulate item and Normal Distribution open and produce output", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips");

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Coin Flips" }).click();
  const coins = page.getByRole("dialog", { name: "Coin Flips" });
  await expect(coins).toBeVisible();
  await coins.getByLabel("Number of trials").fill("16");
  await coins.getByLabel("Seed (optional)").fill("3");
  await coins.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".pane-results").getByText(/16 trials added/)).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Dice Rolls" }).click();
  const dice = page.getByRole("dialog", { name: "Dice Rolls" });
  await expect(dice).toBeVisible();
  await dice.getByLabel("Number of trials").fill("10");
  await dice.getByLabel("Seed (optional)").fill("4");
  await dice.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^sum/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Card Draws" }).click();
  const cards = page.getByRole("dialog", { name: "Card Draws" });
  await expect(cards).toBeVisible();
  await cards.getByLabel("Number of trials").fill("6");
  await cards.getByLabel("Seed (optional)").fill("5");
  await cards.getByRole("button", { name: "Run" }).click();
  await expect(page.locator(".header-row .colhead", { hasText: /^card_1$/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Outlier Demo" }).click();
  await expect(page.getByRole("heading", { name: "Outlier Demo" })).toBeVisible();
  await expect(page.getByRole("group", { name: /Dotplot/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sampling Distribution" }).click();
  await expect(page.getByRole("heading", { name: "Sampling Distribution" })).toBeVisible();
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("cell", { name: "Mean of sample proportions" })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Simulations Hub" }).click();
  await expect(page.getByRole("link", { name: "Law of Large Numbers" })).toBeVisible();

  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Normal Distribution" }).click();
  await expect(page.getByRole("heading", { name: "Normal Distribution" })).toBeVisible();
  await page.getByLabel("x", { exact: true }).fill("1");
  await expect(page.getByRole("textbox", { name: "Probability" })).toHaveValue(/0\.8413/);
  await expectNoAxeViolations(page, "simulate and normal output");
});
