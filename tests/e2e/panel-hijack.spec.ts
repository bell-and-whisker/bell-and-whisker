import { test, expect } from "@playwright/test";

test("a probability calculator does not keep the analysis panel after Summary Measures", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "F Distribution" }).click();
  await expect(page.getByLabel("Numerator df")).toBeVisible();
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Summary Measures" })).toBeVisible();
  await expect(page.getByRole("table", { name: /Summary measures/ })).toBeVisible();
  await expect(page.getByLabel("Numerator df")).toHaveCount(0);
});

test("the legacy survey builder does not keep the analysis panel after Summary Measures", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await expect(page.getByText(/Legacy option/)).toBeVisible();
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("table", { name: /Summary measures/ })).toBeVisible();
  await expect(page.getByText(/Legacy option/)).toHaveCount(0);
});

test("Import CSV loads a generic file that happens to have an id column", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Import CSV" }).click();
  const fileChooser = await chooser;
  await fileChooser.setFiles({
    name: "generic-id.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("id,val1,val2\n1,10,20\n2,11,21\n"),
  });
  await expect(page.getByRole("dialog", { name: "Import Canvas survey results" })).toHaveCount(0);
  await expect(page.getByRole("gridcell", { name: /id, 1/ })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: /val1, 10/ })).toBeVisible();
});
