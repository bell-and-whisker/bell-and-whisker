import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";
import {
  clearSpokenLog,
  expectPhrase,
  installVirtualScreenReader,
  spokenLog,
  startVirtualScreenReader,
} from "./virtual-screen-reader";

test.use({ serviceWorkers: "block" });

test("regression predicts Y at a chosen X", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips&proc=regression&x=DistanceMi&y=DurationMin");
  await expect(page.getByLabel("Predict Y at X")).toBeVisible();
  await page.getByLabel("Predict Y at X").fill("10");
  const table = page.getByRole("table", { name: "Prediction at X = 10" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("cell", { name: "Predicted Y" })).toBeVisible();
  await expectNoAxeViolations(page, "prediction at X");
});

test("histogram title and axis labels can be edited", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByText("Graph labels").click();
  await page.getByLabel("Graph title").fill("Weekday sleep");
  await page.getByLabel("Horizontal axis label").fill("Hours");
  await page.getByLabel("Vertical axis label").fill("Students");
  await expect(page.locator("svg.chart title")).toHaveText("Weekday sleep");
  await expect(page.locator("svg.chart")).toContainText("Hours");
  await expect(page.locator("svg.chart")).toContainText("Students");
  await expectNoAxeViolations(page, "edited histogram labels");
});

test("graph label fields are operable from the keyboard", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByText("Graph labels").click();
  await page.getByLabel("Graph title").focus();
  await page.keyboard.type("Sleep hours");
  await expect(page.locator("svg.chart title")).toHaveText("Sleep hours");
});

test("Spanish graph label fields are translated", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.locator("details.fold summary").click();
  await expect(page.getByLabel("Título del gráfico")).toBeVisible();
  await expectNoAxeViolations(page, "spanish graph labels");
});

test("screen reader hears the graph title field", async ({ page }) => {
  await installVirtualScreenReader(page);
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByText("Graph labels").click();
  await startVirtualScreenReader(page);
  await clearSpokenLog(page);
  await page.getByLabel("Graph title").focus();
  await page.waitForTimeout(200);
  expectPhrase(await spokenLog(page), /Graph title/, "graph title");
});
