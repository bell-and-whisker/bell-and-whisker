import { test, expect, type Page } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

async function tickBoxes(page: Page) {
  return page.locator("svg.chart").first().locator("text[data-tick]").evaluateAll((nodes) =>
    nodes.map((n) => {
      const r = (n as SVGGraphicsElement).getBoundingClientRect();
      return { text: n.textContent ?? "", x: r.x, y: r.y, w: r.width, h: r.height };
    }),
  );
}

function overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  return a.x < b.x + b.w - 1 && a.x + a.w > b.x + 1 && a.y < b.y + b.h - 1 && a.y + a.h > b.y + 1;
}

async function expectTicksDoNotOverlap(page: Page) {
  const boxes = await tickBoxes(page);
  expect(boxes.length).toBeGreaterThan(1);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      expect(overlaps(boxes[i], boxes[j]), `${boxes[i].text} overlaps ${boxes[j].text}`).toBe(false);
    }
  }
}

async function expectMarksInsidePlot(page: Page) {
  const result = await page.locator("svg.chart").first().evaluate((svg) => {
    const plot = svg.querySelector("[data-plot-area]") as SVGGraphicsElement | null;
    if (!plot) return { ok: false, reason: "missing plot area" };
    const area = plot.getBoundingClientRect();
    const marks = [...svg.querySelectorAll("[data-plot-mark], [data-fit-line]")];
    for (const mark of marks) {
      const r = (mark as SVGGraphicsElement).getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const inside =
        r.left >= area.left - 1.5 &&
        r.right <= area.right + 1.5 &&
        r.top >= area.top - 1.5 &&
        r.bottom <= area.bottom + 1.5;
      if (!inside) return { ok: false, reason: `${mark.getAttribute("data-plot-mark") ?? "line"} outside plot` };
    }
    return { ok: true, reason: "" };
  });
  expect(result.ok, result.reason).toBe(true);
}

test("regression line stays inside the plot and tick labels do not overlap", async ({ page }) => {
  await page.goto("/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income");
  const scatter = page.getByRole("group", { name: /Scatterplot of/ });
  await expect(scatter).toBeVisible();
  await expect(page.locator("[data-fit-line]")).toHaveCount(1);
  await expect(scatter).toContainText("ŷ = 25,242 + 1,546x, r = 0.820");
  await expect(page.locator("svg.chart desc").first()).toContainText(/25,242 \+ 1,546x, r = 0\.820/);
  await expect(scatter).toContainText("Adults with a bachelor's degree (%)");
  await expect(scatter).toContainText("Median household income ($)");
  await expectTicksDoNotOverlap(page);
  await expectMarksInsidePlot(page);
  await expectNoAxeViolations(page, "polished regression");
});

test("histogram uses nice bins, solid bars, and adjustable width", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips&proc=histogram&x=DurationMin");
  await expect(page.locator("svg.chart")).toBeVisible();
  await expect(page.getByLabel("Bin start")).toHaveValue("0");
  await expect(page.getByLabel("Bin width")).toHaveValue("20");
  await page.getByRole("button", { name: "Show data table" }).click();
  await expect(page.locator("table")).toContainText("[0 to 20)");
  await expect(page.locator("svg.chart pattern")).toHaveCount(0);
  await expectTicksDoNotOverlap(page);
  await expectMarksInsidePlot(page);
  await page.getByLabel("Bin width").fill("10");
  await page.getByRole("button", { name: "Update bins" }).click();
  await page.getByRole("button", { name: "Show data table" }).click();
  await expect(page.locator("table")).toContainText("[0 to 10)");
  await expectNoAxeViolations(page, "polished histogram");
});

test("boxplot, dotplot, bar, and pie keep labels apart and marks inside the plot", async ({ page }) => {
  const cases = [
    ["/?dataset=nhts-trips&proc=boxplot&x=DurationMin", true],
    ["/?dataset=nhts-trips&proc=dotplot&x=DurationMin", true],
    ["/?dataset=nhts-trips&proc=bar&x=TimeOfDay", true],
    ["/?dataset=nhts-trips&proc=pie&x=TimeOfDay", false],
  ] as const;
  for (const [url, checkPlot] of cases) {
    await page.goto(url);
    await expect(page.locator("svg.chart")).toBeVisible();
    if (checkPlot) {
      await expectTicksDoNotOverlap(page);
      await expectMarksInsidePlot(page);
    }
    await expectNoAxeViolations(page, url);
  }
});
