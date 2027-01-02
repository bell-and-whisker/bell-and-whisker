import { test, expect, type Page } from "@playwright/test";
import { assertChartA11y, expectNoAxeViolations, expectNoPageOverflow } from "./helpers";
import { useLocale } from "./locale";

const MENUS = ["Workspace", "Describe", "Relationships", "Inference", "Probability", "Simulate"] as const;

async function contrastRatio(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const parse = (value: string) => {
      const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/);
      return m ? { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], a: m[4] === undefined ? 1 : Number(m[4]) } : { rgb: [0, 0, 0], a: 0 };
    };
    const over = (fg: { rgb: number[]; a: number }, bg: number[]) => fg.rgb.map((c, i) => Math.round(c * fg.a + bg[i] * (1 - fg.a)));
    const lum = (rgb: number[]) => {
      const f = (u: number) => {
        const c = u / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    };
    const style = getComputedStyle(el);
    const layers: Array<{ rgb: number[]; a: number }> = [];
    let bgEl: Element | null = el;
    while (bgEl) {
      const c = parse(getComputedStyle(bgEl).backgroundColor);
      if (c.a > 0) layers.push(c);
      bgEl = bgEl.parentElement;
    }
    let bg = [255, 255, 255];
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    const fg = lum(over(parse(style.color), bg));
    const L1 = Math.max(fg, lum(bg));
    const L2 = Math.min(fg, lum(bg));
    return (L1 + 0.05) / (L2 + 0.05);
  });
}

test("keyboard walkthrough of every menu, dialog escape, and focus return", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  for (const name of MENUS) {
    const button = page.getByRole("button", { name, exact: true });
    await button.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu", { name });
    await expect(menu).toBeVisible();
    await page.keyboard.press("End");
    await page.keyboard.press("Home");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
  }

  for (const name of MENUS) {
    await page.getByRole("button", { name, exact: true }).click();
    const item = page.getByRole("menu", { name }).getByRole("menuitem").first();
    await item.click();
    const dialog = page.getByRole("dialog");
    if (await dialog.count()) {
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } else {
      await page.goto("/?dataset=weekday-sleep-hours");
    }
  }

  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await page.getByRole("menuitem", { name: "Summary Measures" }).click();
  const dialog = page.getByRole("dialog", { name: "Summary Measures" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeFocused();

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await expect(page.getByRole("dialog", { name: "One Mean" })).toBeVisible();
  for (let i = 0; i < 16; i++) await page.keyboard.press("Tab");
  const trapped = await page.evaluate(() => !!document.activeElement?.closest("dialog"));
  expect(trapped).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Inference", exact: true })).toBeFocused();
});

test("grid editing, range selection, add row and column, and no keyboard trap", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  const grid = page.getByRole("grid", { name: /data grid/ });
  await expect(grid).toHaveAttribute("aria-rowcount", "15");
  await expect(grid.locator('[role="row"][aria-rowindex="1"] [data-r="0"]')).toHaveCount(1);
  await expect(grid.getByRole("rowheader", { name: "case 1", exact: true })).toBeVisible();
  await expect(grid).toHaveAttribute("aria-colcount", "2");
  await expect(grid).toHaveAttribute("aria-multiselectable", "true");
  await expect(page.locator(".header-row").getByText("Sleep", { exact: true })).toBeVisible();
  await expect(grid.locator('[data-r="0"][data-c="0"]')).toHaveAttribute("aria-label", "Sleep, 5");

  const first = grid.locator('[data-r="0"][data-c="0"]');
  await first.focus();
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");
  const editor = page.getByRole("textbox", { name: /Edit Sleep, row 1/ });
  await expect(editor).toBeVisible();
  await editor.fill("8");
  await page.keyboard.press("Enter");
  await expect(grid.locator('[data-r="0"][data-c="0"]')).toHaveText("8");

  await first.focus();
  await page.keyboard.press("Shift+ArrowDown");
  await expect(grid.locator('[data-r="1"][data-c="0"]')).toHaveAttribute("aria-selected", "true");
  await expect(first).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "Resize" }).click();
  const resize = page.getByRole("dialog", { name: "Resize table" });
  await resize.getByLabel("How many").fill("1");
  await resize.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".meta-line").filter({ hasText: "16 rows" })).toBeVisible();
  await page.getByRole("button", { name: "Resize" }).click();
  await page.getByRole("dialog", { name: "Resize table" }).getByLabel("Rows or columns").selectOption("columns");
  await page.getByRole("dialog", { name: "Resize table" }).getByRole("button", { name: "Apply" }).click();
  await expect(page.locator(".header-row").getByText("Column 2", { exact: true })).toBeVisible();

  const last = grid.locator('[data-r="15"][data-c="1"]');
  await last.focus();
  await expect(last).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(last).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(grid).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="grid"]'))).toBe(false);
});

test("survey, calculators, and simulation hub are reachable and escapable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await expect(page.getByRole("tab", { name: "Survey builder" })).toBeVisible();
  await page.getByRole("tab", { name: "Merge submissions" }).click();
  await expect(page.getByRole("tab", { name: "Merge submissions" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Binomial Distribution" }).click();
  await page.getByLabel("x", { exact: true }).fill("5");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("status").filter({ hasText: /P\(X ≤ 5\)/ })).toBeVisible();

  await page.getByRole("button", { name: "Simulate", exact: true }).click();
  await page.getByRole("menuitem", { name: "Simulations Hub" }).click();
  await expect(page.getByRole("link", { name: "Law of Large Numbers" })).toBeVisible();
  await page.goto("/simulations/01-law-of-large-numbers.html");
  await page.getByLabel("Seed (optional)").fill("2027");
  await page.getByRole("button", { name: "Use this seed" }).click();
  await expect(page.locator("#bw-seed-status")).toContainText("Seed 2027");
  await page.getByRole("button", { name: "Flip 1", exact: true }).click();
  const first = await page.locator("#recent").innerText();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Use this seed" }).click();
  await page.getByRole("button", { name: "Flip 1", exact: true }).click();
  await expect(page.locator("#recent")).toHaveText(first);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("focus indicator contrast, sticky header, names, and target size", async ({ page }) => {
  await page.goto("/?dataset=nhts-trips");
  const describe = page.getByRole("button", { name: "Describe", exact: true });
  await describe.focus();
  const outline = await describe.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: s.outlineWidth, color: s.outlineColor, style: s.outlineStyle };
  });
  expect(outline.style).not.toBe("none");
  expect(parseFloat(outline.width)).toBeGreaterThanOrEqual(2);

  const cell = page.locator('[data-r="12"][data-c="0"]');
  await page.locator('[data-r="0"][data-c="0"]').focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowDown");
  const obscured = await cell.evaluate((el) => {
    const header = document.querySelector(".header-row");
    if (!header) return false;
    const a = el.getBoundingClientRect();
    const b = header.getBoundingClientRect();
    return a.top < b.bottom - 1 && a.bottom > b.top + 1;
  });
  expect(obscured).toBe(false);

  const snapshot = await page.getByRole("navigation", { name: "Main task menus" }).ariaSnapshot();
  expect(snapshot).toContain("Workspace");
  expect(snapshot).toContain("Describe");

  const small = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, input, select, textarea, a")];
    return nodes.flatMap((el) => {
      const r = el.getBoundingClientRect();
      if (el.classList.contains("vh") || (el instanceof HTMLInputElement && el.type === "file")) return [];
      if (r.width <= 1 || r.height <= 1) return [];
      if (r.width + 0.5 < 24 || r.height + 0.5 < 24) return [`${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.trim()} ${Math.round(r.width)}x${Math.round(r.height)}`];
      return [];
    });
  });
  expect(small, small.join("; ")).toEqual([]);
});

test("reflow, zoom, and text spacing keep content and controls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoPageOverflow(page);

  await page.setViewportSize({ width: 640, height: 800 });
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await expectNoPageOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.addStyleTag({
    content: `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
      p { margin-bottom: 2em !important; }`,
  });
  await expect(page.getByRole("button", { name: "Workspace", exact: true })).toBeVisible();
  await expect(page.getByRole("grid")).toBeVisible();
  await expectNoPageOverflow(page);

  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await page.evaluate(() => { document.documentElement.style.zoom = "4"; });
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Describe", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Summary Measures" })).toBeVisible();
});

test("portrait and landscape keep the workspace usable", async ({ page }) => {
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    await page.goto("/?dataset=weekday-sleep-hours");
    await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
    await expect(page.getByRole("grid")).toBeVisible();
    await expectNoPageOverflow(page);
  }
});

test("contrast, forced colors, and reduced motion", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  expect(await contrastRatio(page, "h1")).toBeGreaterThanOrEqual(4.5);
  expect(await contrastRatio(page, ".menu-bar button")).toBeGreaterThanOrEqual(4.5);
  await expectNoAxeViolations(page, "default contrast");

  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep");
  await expect(page.locator('svg.chart')).toBeVisible();
  const cell = page.locator('[data-r="0"][data-c="0"]');
  await cell.focus();
  const selected = await cell.evaluate((el) => getComputedStyle(el).outlineStyle !== "none" || getComputedStyle(el).boxShadow !== "none");
  expect(selected).toBe(true);
  const graphStroke = await page.locator('svg.chart rect[data-plot-mark], svg.chart line').first().evaluate((el) => {
    const s = getComputedStyle(el);
    return s.stroke !== "none" || s.fill !== "none";
  });
  expect(graphStroke).toBe(true);
  await page.getByRole("button", { name: "Describe", exact: true }).focus();
  const ring = await page.getByRole("button", { name: "Describe", exact: true }).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(ring).not.toBe("none");

  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "none" });
  for (const file of [
    "01-law-of-large-numbers.html",
    "02-population-grid-sampling.html",
    "03-central-limit-theorem.html",
    "04-confidence-intervals.html",
    "05-randomization-hypothesis-test.html",
  ]) {
    await page.goto(`/simulations/${file}`);
    const reduced = await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    expect(reduced, file).toBe(true);
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    await page.getByRole("button", { name: "Pause" }).click();
    await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  }
});

test("every graph type has alt text and a keyboard-reachable data table", async ({ page }) => {
  const graphs: Array<[string, string]> = [
    ["/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep", "Histogram"],
    ["/?dataset=weekday-sleep-hours&proc=boxplot&x=Sleep", "Boxplot"],
    ["/?dataset=weekday-sleep-hours&proc=dotplot&x=Sleep", "Dotplot"],
    ["/?dataset=fatal-crashes-by-day&proc=bar&x=Day", "Bar"],
    ["/?dataset=fatal-crashes-by-day&proc=pie&x=Day", "Pie"],
    ["/?dataset=state-education-and-income&proc=scatter&x=Bachelors&y=Income", "Scatter"],
    ["/?dataset=weekday-sleep-hours&proc=qq&x=Sleep", "QQ"],
    ["/?dataset=weekday-sleep-hours&proc=stem&x=Sleep", "Stem"],
    ["/?dataset=u-s-union-membership&proc=timeseries&x=UnionRatePct", "Time"],
    ["/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income", "Regression"],
    ["/?dataset=oxnard-daily-high-temperatures&proc=boxplot&x=TMAX", "Boxplot"],
  ];
  for (const [url, label] of graphs) {
    await page.goto(url);
    if (label === "Stem") {
      await expect(page.getByRole("table", { name: /Stem-and-leaf/ })).toBeVisible();
      await expect(page.getByText(/Stem-and-leaf of/)).toBeVisible();
      continue;
    }
    await expect(page.locator('svg.chart').first()).toBeVisible();
    const desc = page.locator('svg.chart desc').first();
    await expect(desc).not.toHaveText("");
    const before = await desc.textContent();
    await assertChartA11y(page);
    if (label === "Histogram") {
      await page.locator("#bin-width").fill("2");
      await page.getByRole("button", { name: "Update bins" }).click();
      await expect(desc).not.toHaveText(before ?? "");
    }
  }

  for (const proc of ["Normal Distribution", "t Distribution", "Chi-Square Distribution", "F Distribution", "Binomial Distribution"]) {
    await page.goto("/");
    await page.getByRole("button", { name: "Probability", exact: true }).click();
    await page.getByRole("menuitem", { name: proc }).click();
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.locator('svg.chart')).toBeVisible();
    const before = await page.locator('svg.chart desc').textContent();
    await page.getByLabel("x", { exact: true }).fill(proc === "Binomial Distribution" ? "4" : "0");
    await page.getByRole("button", { name: "Compute" }).click();
    await expect(page.locator('svg.chart desc')).not.toHaveText(before ?? "");
    const tableToggle = page.getByRole("button", { name: /data table/ });
    if (await tableToggle.count()) {
      const label = await tableToggle.first().innerText();
      if (/Show data table|View data table/.test(label)) await tableToggle.first().click();
    }
    await assertChartA11y(page);
  }

  await page.goto("/simulations/01-law-of-large-numbers.html");
  await expect(page.locator('svg.chart')).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();
  await page.goto("/simulations/08-variable-sorter-question-builder.html");
  await expect(page.getByRole("table", { name: /Sorted variable counts/ })).toBeVisible();
});

test("errors, labels, status messages, and pointer cancellation", async ({ page }) => {
  await page.goto("/?dataset=weekday-sleep-hours");
  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await page.getByRole("radio", { name: "With summary" }).check();
  await page.getByLabel("Sample size").fill("3");
  await page.getByLabel("Sample mean").fill("4");
  await page.getByLabel("Sample SD").fill("0");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("alert")).toContainText(/SD|variation|greater than 0/);

  await page.goto("/");
  await page.getByRole("button", { name: "Probability", exact: true }).click();
  await page.getByRole("menuitem", { name: "Normal Distribution" }).click();
  await expect(page.getByLabel("Mean", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Standard deviation")).toBeVisible();
  await page.getByLabel("Standard deviation").fill("0");
  await page.getByRole("button", { name: "Compute" }).click();
  await expect(page.getByRole("status").filter({ hasText: /greater than 0/ })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("NaN");
  await expect(page.locator("body")).not.toContainText("Infinity");

  const compute = page.getByRole("button", { name: "Compute" });
  const box = await compute.boundingBox();
  expect(box).toBeTruthy();
  await page.mouse.move(box!.x + 4, box!.y + 4);
  await page.mouse.down();
  await page.mouse.move(box!.x + 4, box!.y + 80);
  await page.mouse.up();
  await expect(page.getByRole("status").filter({ hasText: /greater than 0/ })).toBeVisible();

  await page.goto("/?dataset=weekday-sleep-hours&proc=summary&x=Sleep");
  await expect(page.locator(".live")).toContainText(/Summary|computed|Loaded|Ready/i);

  await page.goto("/");
  await page.getByRole("button", { name: "Describe", exact: true }).hover();
  await expect(page.getByRole("menu", { name: "Describe" })).toHaveCount(0);
  const hoverOnly = await page.evaluate(() => [...document.querySelectorAll("[title]")].filter((el) => !(el.textContent ?? "").trim() && !el.getAttribute("aria-label")).length);
  expect(hoverOnly).toBe(0);
});

test("Spanish mode keeps axe, 320 px reflow, and 200 percent zoom usable", async ({ page }) => {
  await useLocale(page, "es");
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("button", { name: "Describir", exact: true })).toBeVisible();
  await expectNoAxeViolations(page, "Spanish workspace");
  await page.setViewportSize({ width: 320, height: 720 });
  await expectNoPageOverflow(page);
  await expectNoAxeViolations(page, "Spanish 320px");
  await page.setViewportSize({ width: 640, height: 800 });
  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("button", { name: "Describir", exact: true })).toBeVisible();
  await expectNoAxeViolations(page, "Spanish 640px");
});
