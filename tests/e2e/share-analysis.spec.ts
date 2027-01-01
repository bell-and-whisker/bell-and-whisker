import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("analysis links reopen a bundled recipe and malformed links are ignored", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  await page.getByRole("button", { name: "Copy steps" }).click();
  await expect(page.getByRole("status")).toContainText("Copied the analysis steps");
  await page.getByRole("button", { name: "Copy link to this analysis" }).click();
  await expect(page.getByRole("status")).toContainText("Copied a link to this analysis");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain("dataset=weekday-sleep-hours");
  expect(link).toContain("recipe=");
  expect(link).not.toContain("Sleep,");
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Histogram" })).toBeVisible();
  const href = await page.evaluate(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("dataset");
  });
  expect(href).toBe("weekday-sleep-hours");

  await page.goto("/?dataset=weekday-sleep-hours&recipe=not-a-recipe");
  await expect(page.getByRole("status")).toContainText("could not be read");
  await expect(page.getByRole("grid")).toBeVisible();
  await expectNoAxeViolations(page, "malformed analysis link");
});
