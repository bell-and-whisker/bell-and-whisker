import { test, expect, type Page } from "@playwright/test";
import {
  formatGolden,
  formatGoldenPValue,
  loadGoldens,
  matchesUnrounded,
  type DecimalSetting,
} from "./helpers/exact-round";
import {
  PROCEDURES,
  assertPageAlive,
  attachErrorTrap,
  gotoDataset,
  openMenuProcedure,
  setDisplayDigits,
  url,
} from "./helpers/app";

const goldens = loadGoldens();
const SETTINGS: DecimalSetting[] = ["default", "2", "4", "Unrounded"];

async function assertProcedureAtSetting(
  page: Page,
  proc: (typeof PROCEDURES)[number],
  setting: DecimalSetting,
): Promise<void> {
  const errors = attachErrorTrap(page);
  await gotoDataset(page, proc.dataset);
  await proc.run(page);
  await setDisplayDigits(page, setting);
  await assertPageAlive(page, errors, `${proc.label} @ ${setting}`);
  await expect(
    page.getByRole("heading", { level: 2, name: proc.expectedHeading }).first(),
    `${proc.label} @ ${setting}: heading matches procedure`,
  ).toBeVisible();

  const expectedItems = proc.goldenValues(goldens);
  if (expectedItems.length === 0) return;

  let text = await page.locator("body").innerText();
  if (proc.category === "probability") {
    const probInput = page.getByRole("textbox", { name: "Probability" }).first();
    if (await probInput.count()) {
      text += " " + (await probInput.inputValue());
    }
  }

  for (const item of expectedItems) {
    if (setting === "Unrounded") {
      expect(
        matchesUnrounded(text, item.value),
        `${proc.label} @ Unrounded: expected ~${item.value} (${item.label})`,
      ).toBe(true);
    } else {
      const expectedStr = item.isPValue
        ? formatGoldenPValue(item.value, setting)
        : formatGolden(item.value, setting);
      expect(
        text,
        `${proc.label} @ ${setting}: expected "${expectedStr}" (${item.label})`,
      ).toContain(expectedStr);
    }
  }
}

test.describe("Procedure x Decimal Setting matrix", () => {
  for (const proc of PROCEDURES) {
    test(`${proc.label} across {default, 2, 4, Unrounded}`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors = attachErrorTrap(page);
      await gotoDataset(page, proc.dataset);
      await proc.run(page);

      const expectedItems = proc.goldenValues(goldens);

      for (const setting of SETTINGS) {
        await setDisplayDigits(page, setting);
        await assertPageAlive(page, errors, `${proc.label} @ ${setting}`);

        // Heading matches procedure
        await expect(
          page.getByRole("heading", { level: 2, name: proc.expectedHeading }).first(),
          `${proc.label} @ ${setting}: heading matches procedure`,
        ).toBeVisible();

        if (expectedItems.length === 0) continue;

        // Read results text (for calculators, also read Probability input value)
        let text = await page.locator("body").innerText();
        if (proc.category === "probability") {
          const probInput = page.getByRole("textbox", { name: "Probability" }).first();
          if (await probInput.count()) {
            text += " " + (await probInput.inputValue());
          }
        }

        for (const item of expectedItems) {
          if (setting === "Unrounded") {
            expect(
              matchesUnrounded(text, item.value),
              `${proc.label} @ Unrounded: expected ~${item.value} (${item.label})`,
            ).toBe(true);
          } else {
            const expectedStr = item.isPValue
              ? formatGoldenPValue(item.value, setting)
              : formatGolden(item.value, setting);
            expect(
              text,
              `${proc.label} @ ${setting}: expected "${expectedStr}" (${item.label})`,
            ).toContain(expectedStr);
          }
        }
      }
    });
  }

  test("Decimal setting '0' availability check (open question: DisplayDigits.tsx currently offers 2,3,4,6,Unrounded)", async ({
    page,
  }) => {
    test.fail(true, "DisplayDigits.tsx currently only provides options 2, 3, 4, 6, Unrounded (-1); 0 decimal places is not yet in the UI");
    await gotoDataset(page, "bmi-of-men");
    await openMenuProcedure(page, "Describe", "Summary Measures");
    await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    const options = await page.locator("#display-digits option").evaluateAll((els) =>
      els.map((el) => (el as HTMLOptionElement).value),
    );
    expect(options, "decimal-0 UI option missing (dev side adding)").toContain("0");
  });

  for (const proc of PROCEDURES) {
    test(`${proc.label} at 0 decimal places`, async ({ page }) => {
      test.fail(true, "decimal-0 UI option missing (dev side adding)");
      test.setTimeout(90_000);
      await assertProcedureAtSetting(page, proc, "0");
    });
  }
});

test.describe("View-switch sequences (calculator -> inference -> describe -> simulate -> back)", () => {
  test("Normal -> One Mean -> Summary Measures -> Dice Rolls -> Normal -> One Mean", async ({ page }) => {
    test.setTimeout(90_000);
    const errors = attachErrorTrap(page);
    await gotoDataset(page, "weekday-sleep-hours");

    // 1. Calculator: Normal
    await openMenuProcedure(page, "Probability", "Normal Distribution");
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Normal Distribution/i })).toBeVisible();
    await expect(page.locator("svg.chart")).toBeVisible();
    await assertPageAlive(page, errors, "step 1: Normal");

    // 2. Inference: One Mean
    await openMenuProcedure(page, "Inference", "One Mean");
    const oneMeanDialog = page.getByRole("dialog");
    await oneMeanDialog.getByLabel("Null value").fill("8");
    await oneMeanDialog.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /One Mean/i })).toBeVisible();
    await expect(page.getByRole("table", { name: /One Mean test/i })).toBeVisible();
    await assertPageAlive(page, errors, "step 2: One Mean");

    // 3. Describe: Summary Measures
    await openMenuProcedure(page, "Describe", "Summary Measures");
    await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Summary Measures/i })).toBeVisible();
    await expect(page.getByRole("table", { name: /Summary measures/i })).toBeVisible();
    await expect(page.getByRole("table", { name: /One Mean test/i })).toHaveCount(0);
    await assertPageAlive(page, errors, "step 3: Summary Measures");

    // 4. Simulate: Dice Rolls
    await openMenuProcedure(page, "Simulate", "Dice Rolls");
    await page.getByRole("dialog").getByRole("button", { name: /Run|Simulate|Roll|Compute/i }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Dice Rolls/i })).toBeVisible();
    await expect(page.getByRole("table", { name: /Summary measures/i })).toHaveCount(0);
    await assertPageAlive(page, errors, "step 4: Dice Rolls");

    // 5. Back to Calculator: Binomial (Between mode)
    await openMenuProcedure(page, "Probability", "Binomial Distribution");
    await page.getByRole("tab", { name: "Between" }).click();
    await page.getByLabel("a", { exact: true }).fill("3");
    await page.getByLabel("b", { exact: true }).fill("7");
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Binomial Distribution/i })).toBeVisible();
    await expect(page.locator("svg.chart")).toBeVisible();
    await assertPageAlive(page, errors, "step 5: Binomial Between");

    // 6. Back to Describe: Summary Measures
    await openMenuProcedure(page, "Describe", "Summary Measures");
    await page.getByRole("dialog").getByRole("button", { name: "Compute" }).click();
    await expect(page.getByRole("heading", { level: 2, name: /Summary Measures/i })).toBeVisible();
    await expect(page.getByRole("table", { name: /Summary measures/i })).toBeVisible();
    await assertPageAlive(page, errors, "step 6: Summary Measures");
  });
});
