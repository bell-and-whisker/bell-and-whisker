import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

async function openHarness(page: Page, query = "") {
  await page.goto(`/embed-harness.html${query}`);
  const frame = page.frameLocator("#app-frame");
  await expect(frame.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();
  return frame;
}

test("embedded app loads and a dataset link works inside the frame", async ({ page }) => {
  const frame = await openHarness(page, "?dataset=weekday-sleep-hours");
  await expect(frame.getByRole("grid", { name: /Weekday Sleep Hours data grid/ })).toBeVisible();
  await expect(frame.locator(".pill")).toContainText("15 rows");
});

test("keyboard focus can enter and leave the embedded app", async ({ page }) => {
  await openHarness(page);
  await page.getByRole("button", { name: "Focus before the frame" }).focus();
  let entered = false;
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    entered = await page.evaluate(() => document.activeElement?.id === "app-frame");
    if (entered) break;
  }
  expect(entered).toBeTruthy();
  await page.keyboard.press("Tab");
  const inside = await page.evaluate(() => {
    const frame = document.getElementById("app-frame") as HTMLIFrameElement;
    return frame.contentDocument?.activeElement?.tagName ?? "";
  });
  expect(inside.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Focus after the frame" }).focus();
  await expect(page.getByRole("button", { name: "Focus after the frame" })).toBeFocused();
});

test("export shows a clear message when the frame blocks downloads", async ({ page }) => {
  const frame = await openHarness(page, "?downloads=0&dataset=weekday-sleep-hours");
  await frame.getByRole("button", { name: "Workspace", exact: true }).click();
  await frame.getByRole("menuitem", { name: "Export CSV" }).click();
  await expect(frame.getByRole("alert")).toContainText(/Downloads are blocked/);
  await expect(frame.getByRole("link", { name: "Open Bell and Whisker in a new tab" })).toBeVisible();
  await expect(frame.getByLabel(/File text for/)).toBeVisible();
});

test("blocked IndexedDB does not stop the embedded app", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      configurable: true,
      get() {
        throw new Error("storage partitioned");
      },
    });
  });
  const frame = await openHarness(page, "?dataset=weekday-sleep-hours");
  await expect(frame.getByRole("grid", { name: /Weekday Sleep Hours data grid/ })).toBeVisible();
  await expect(frame.locator(".pill")).toContainText("15 rows");
  await expect(frame.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
});

test("framed workspace has zero axe violations", async ({ page }) => {
  await openHarness(page, "?dataset=weekday-sleep-hours");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("the app document does not forbid framing", async ({ page }) => {
  const response = await page.goto("/");
  const csp = response?.headers()["content-security-policy"] ?? "";
  const xfo = response?.headers()["x-frame-options"] ?? "";
  expect(csp.toLowerCase()).not.toContain("frame-ancestors");
  expect(xfo).toBe("");
  const html = readFileSync("dist/index.html", "utf8");
  expect(html).not.toMatch(/http-equiv=["']Content-Security-Policy["']/i);
  expect(html).not.toMatch(/frame-ancestors/i);
});
