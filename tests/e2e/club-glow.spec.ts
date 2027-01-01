import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";
import { useLocale } from "./locale";

test.use({ serviceWorkers: "block" });

async function openClub(page: import("@playwright/test").Page) {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByRole("button", { name: /Theme:/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "club");
}

test("Club headings stay real case and are shown in capitals", async ({ page }) => {
  await openClub(page);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Bell and Whisker");
  await expect(heading).toHaveCSS("text-transform", "uppercase");
  await expect(page.getByRole("heading", { name: "Histogram" })).toHaveCSS("text-transform", "uppercase");
  await expectNoAxeViolations(page, "club aggressive histogram");
});

test("Spanish Club headings stay in the translated real case", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByRole("button", { name: /Tema:/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bell and Whisker");
  await expect(page.getByRole("heading", { name: "Histograma" })).toBeVisible();
  await expectNoAxeViolations(page, "spanish club histogram");
});

test("Office stays the default theme", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "office");
});

test("Club focus ring stays visible outside the glow", async ({ page }) => {
  await openClub(page);
  const button = page.getByRole("button", { name: "Update bins" });
  await button.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  const style = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outline: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, shadow: s.boxShadow };
  });
  expect(style.outline).not.toBe("none");
  expect(parseFloat(style.width)).toBeGreaterThanOrEqual(2);
  expect(style.shadow).not.toBe("none");
});

test("Club chart markers stay distinct by shape, not color alone", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await page.getByRole("button", { name: /Theme:/ }).click();
  await page.getByLabel("Mark mean").check();
  await page.getByLabel("Mark median").check();
  await expect(page.locator('[data-plot-mark="mean-cap"]')).toHaveCount(1);
  await expect(page.locator('[data-plot-mark="median-cap"]')).toHaveCount(1);
  const shapes = await page.evaluate(() => ({
    mean: document.querySelector('[data-plot-mark="mean-cap"]')?.tagName,
    median: document.querySelector('[data-plot-mark="median-cap"]')?.tagName,
    medianDash: getComputedStyle(document.querySelector('[data-plot-mark="median"]')!).strokeDasharray,
  }));
  expect(shapes.mean).toBe("polygon");
  expect(shapes.median).toBe("circle");
  expect(shapes.medianDash).not.toBe("none");
});

test("Club theme adds no animation, and reduced motion turns any motion off", async ({ page }) => {
  await openClub(page);
  const moving = await page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => {
    const s = getComputedStyle(el);
    return (s.animationName && s.animationName !== "none") || (s.transitionDuration && s.transitionDuration !== "0s");
  }).length);
  expect(moving).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(() => [...document.querySelectorAll("*")].every((el) => {
    const s = getComputedStyle(el);
    return (s.animationName === "none" || s.animationName === "") && (s.transitionDuration === "0s" || s.transitionDuration === "");
  }));
  expect(reduced).toBe(true);
});

test("forced colors remove Club glows, gradients, and chart filters", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openClub(page);
  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const bar = document.querySelector('svg.chart rect[data-plot-mark="bar"]');
    return {
      image: body.backgroundImage,
      filter: bar ? getComputedStyle(bar).filter : "missing",
      shadow: getComputedStyle(document.querySelector(".card")!).boxShadow,
    };
  });
  expect(styles.image).toBe("none");
  expect(styles.filter === "none" || styles.filter === "").toBe(true);
  expect(styles.shadow).toBe("none");
});
