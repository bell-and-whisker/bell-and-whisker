import { test, expect } from "@playwright/test";
import { expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

test("survey builder, hosted form, and merger pass axe", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await expect(page.getByRole("tab", { name: "Survey builder" })).toBeVisible();
  await expect(page.getByText(/Your instructor sees who submitted/)).toBeVisible();
  await expectNoAxeViolations(page, "survey builder");

  await page.getByRole("tab", { name: "Take survey" }).click();
  await expectNoAxeViolations(page, "take survey empty");

  await page.goto("/?survey=sp27-60702");
  await expect(page.getByRole("heading", { level: 3, name: /Introduction to Statistics Spring 2027/ })).toBeVisible();
  await page.getByLabel(/Typical hours of sleep/).fill("7");
  await page.getByLabel(/Primary commute mode/).selectOption("Bus");
  await expectNoAxeViolations(page, "hosted survey form");

  await page.getByRole("tab", { name: "Merge submissions" }).click();
  await expect(page.getByLabel("Canvas submissions ZIP")).toBeVisible();
  await expectNoAxeViolations(page, "survey merger");
});

test("survey screens reflow at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?survey=sp27-60702");
  await expect(page.getByRole("heading", { level: 3, name: /Introduction to Statistics Spring 2027/ })).toBeVisible();
  await expectNoPageOverflow(page);
  await expectNoAxeViolations(page, "survey 320");
});
