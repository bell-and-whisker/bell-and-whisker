import { test, expect } from "@playwright/test";
import { attachErrorTrap, gotoDataset, openMenuProcedure, url } from "./helpers/app";

test.describe("Known Round-2 bugs (marked test.fail while open; clear when fix PRs land)", () => {
  test("[R2-01] Unrounded does not blank One Mean or Binomial calculator", async ({ page }) => {
    const errors = attachErrorTrap(page);
    await gotoDataset(page, "weekday-sleep-hours");
    await openMenuProcedure(page, "Inference", "One Mean");
    await page.getByLabel("Null value").fill("8");
    await page.getByRole("button", { name: "Compute" }).click();
    await page.getByLabel("Display decimal places").selectOption("-1");
    expect((await page.locator("body").innerText()).trim().length).toBeGreaterThan(40);
    await expect(page.getByRole("table", { name: /One Mean test/i })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("[R2-02] After One Mean, Simulate > Dice Rolls replaces the One Mean body", async ({ page }) => {
    test.fail(true, "R2-02: Simulate > Dice Rolls after One Mean changes heading but keeps One Mean body");
    await gotoDataset(page, "weekday-sleep-hours");
    await openMenuProcedure(page, "Inference", "One Mean");
    await page.getByLabel("Null value").fill("8");
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("table", { name: /One Mean test/i })).toBeVisible();

    await openMenuProcedure(page, "Simulate", "Dice Rolls");
    await page.getByRole("dialog").getByRole("button", { name: /Run|Simulate|Roll|Compute/i }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Dice Rolls/i })).toBeVisible();
    // Body must NOT still show the One Mean test table
    await expect(page.getByRole("table", { name: /One Mean test/i })).toHaveCount(0);
  });

  test("[R2-03] p=0.0455 at 2 dp does not say 'P-value is 0.05, which is less than α'", async ({ page }) => {
    test.fail(true, "R2-03: p=0.0455 displays 0.05 at 2 dp while decision text says '0.05, which is less than α'");
    await page.goto(url("/"));
    await openMenuProcedure(page, "Inference", "One Proportion");
    await page.getByRole("radio", { name: "With summary" }).check();
    await page.getByLabel("Number of successes").fill("60");
    await page.getByLabel("Number of observations").fill("100");
    await page.getByRole("button", { name: "Compute" }).click();
    await page.getByLabel("Display decimal places").selectOption("2");
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/P-value is 0\.05,\s*which is less than/i);
  });

  test("[R2-04] Chi-square independence conclusion names the selected column variable", async ({ page }) => {
    test.fail(true, "R2-04: Chi-square independence conclusion names the wrong second column variable");
    await page.goto(url("/"));
    // Import a 3-column CSV so column 2 != column 3
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("menuitem", { name: "Import CSV" }).click();
    const fc = await chooser;
    await fc.setFiles({
      name: "r2-04.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "agrp,xB,agrp_u\n" +
          "A,1,U1\nA,2,U1\nA,3,U1\nA,4,U1\nA,5,U1\n" +
          "B,1,U2\nB,2,U2\nB,3,U2\nB,4,U2\nB,5,U2\n" +
          "A,1,U2\nB,2,U1\n",
      ),
    });
    await expect(page.getByRole("columnheader", { name: "agrp_u" })).toBeVisible();
    await openMenuProcedure(page, "Inference", "Chi-Square Independence");
    const dialog = page.getByRole("dialog");
    const selects = dialog.locator("select");
    await selects.nth(0).selectOption("agrp");
    await selects.nth(1).selectOption("agrp_u");
    await dialog.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("table", { name: /Chi-square test of independence/i })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).toContain("agrp and agrp_u are associated");
    expect(body).not.toMatch(/agrp and xB are associated/i);
  });

  test("[R2-05] Chi-square GOF preserves category names and handles category/count tables", async ({ page }) => {
    test.fail(true, "R2-05: GOF relabels categories 1,2,3 and counts fatal-crashes-by-day as 1 per row");
    await gotoDataset(page, "fatal-crashes-by-day");
    await openMenuProcedure(page, "Inference", "Chi-Square Goodness-of-Fit");
    const dialog = page.getByRole("dialog");
    await dialog.locator("select").first().selectOption("Day");
    await dialog.getByRole("button", { name: "Compute" }).click();
    const body = await page.locator("body").innerText();
    expect(body).toContain("Mon");
    expect(body).toContain("27.12");
  });

  test("[R2-06] Binomial '=' result includes closing parenthesis in P(X = 5)", async ({ page }) => {
    test.fail(true, "R2-06: Binomial '=' result drops closing parenthesis ('P(X = 0.1789')");
    await page.goto(url("/"));
    await openMenuProcedure(page, "Probability", "Binomial Distribution");
    await page.getByLabel("Number of trials").fill("20");
    await page.getByLabel("Success probability").fill("0.3");
    await page.getByLabel("Inequality").selectOption("equal");
    await page.getByLabel("x", { exact: true }).fill("5");
    await page.getByRole("button", { name: "Compute" }).click();
    const body = await page.locator("body").innerText();
    expect(body).toContain("P(X = 5)");
    expect(body).not.toMatch(/P\(X = 0\.1789/);
  });

  test("[R2-07] Binomial does not crash the page at n = 150,000", async ({ page }) => {
    test.fail(true, "R2-07: Binomial crashes with Maximum call stack size exceeded at n >= 150,000");
    const errors = attachErrorTrap(page);
    await page.goto(url("/"));
    await openMenuProcedure(page, "Probability", "Binomial Distribution");
    await page.getByLabel("Success probability").fill("0.3");
    await page.getByLabel("x", { exact: true }).fill("45000");
    await page.getByLabel("Number of trials").fill("150000");
    // Live recalculation crashes immediately on n >= 150,000; check page alive right away
    await page.waitForTimeout(300);
    expect((await page.locator("body").innerText()).trim().length).toBeGreaterThan(40);
    expect(errors).toEqual([]);
  });

  test("[R2-08] One-Way ANOVA accepts unstacked columns (oat-yields-by-variety) or preserves results", async ({
    page,
  }) => {
    test.fail(true, "R2-08: ANOVA rejects unstacked one-column-per-group layout and resets results pane");
    await gotoDataset(page, "oat-yields-by-variety");
    await openMenuProcedure(page, "Inference", "One-Way ANOVA");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Compute" }).click();
    const body = await page.locator("body").innerText();
    expect(body).toContain("3.3169");
  });

  test("[R2-09] Correlation & Linear Fit first results table is above the fold at 1366x768", async ({ page }) => {
    test.fail(true, "R2-09: Correlation & Linear Fit tables render below the 768px fold");
    await page.setViewportSize({ width: 1366, height: 768 });
    await gotoDataset(page, "bike-share-temperature-and-rentals");
    await openMenuProcedure(page, "Relationships", "Correlation & Linear Fit");
    const dialog = page.getByRole("dialog");
    const selects = dialog.locator("select");
    await selects.nth(0).selectOption("Temp");
    await selects.nth(1).selectOption("BikesRented");
    await dialog.getByRole("button", { name: "Compute" }).click();
    const table = page.locator("main table, #results-pane table, [role='region'] table").first();
    await expect(table).toBeVisible();
    const box = await table.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(768);
  });

  test("[C-02] Mean of [1.2345, 1.2345, 1.2355, 1.2355] displays as 1.24 at 2 dp", async ({ page }) => {
    test.fail(true, "C-02: 1.235 computed as 1.2349999999999999 displays as 1.23 at 2 dp");
    await page.goto(url("/"));
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("menuitem", { name: "Import CSV" }).click();
    const fc = await chooser;
    await fc.setFiles({
      name: "c02.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("x\n1.2345\n1.2345\n1.2355\n1.2355\n"),
    });
    await openMenuProcedure(page, "Describe", "Summary Measures");
    await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    await page.getByLabel("Display decimal places").selectOption("2");
    // Q3 and Max of this sample are 1.2355, which already display as 1.24 at 2 dp.
    // Assert the Mean cell itself so the check cannot pass on those other columns.
    const table = page.getByRole("table", { name: /Summary measures/i });
    const headers = await table.locator("thead th").allInnerTexts();
    const meanIdx = headers.findIndex((h) => h.trim() === "Mean");
    expect(meanIdx, "Summary Measures table has a Mean column").toBeGreaterThanOrEqual(0);
    const cells = await table.locator("tbody tr").first().locator("td").allInnerTexts();
    expect(cells[meanIdx]?.trim()).toBe("1.24");
  });
});
