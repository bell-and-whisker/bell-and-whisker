import { test, expect, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";

const SLOW_4G = {
  offline: false,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
  latency: 150,
};

async function throttle(page: Page) {
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await client.send("Network.emulateNetworkConditions", SLOW_4G);
  return client;
}

async function usable(page: Page) {
  await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Describe", exact: true })).toBeVisible();
}

test("low-end Chromebook proxy stays within the Slow 4G budget", async ({ page, browser }) => {
  await throttle(page);

  const cold0 = Date.now();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await usable(page);
  const coldMs = Date.now() - cold0;

  const warm0 = Date.now();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await usable(page);
  const warmMs = Date.now() - warm0;

  const load0 = Date.now();
  await page.goto("/?dataset=nhts-trips-50k");
  await expect(page.getByRole("grid")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".live")).toContainText(/50,?000|50000/);
  const nhtsMs = Date.now() - load0;

  const graphs: Array<[string, string]> = [
    ["/?dataset=weekday-sleep-hours&proc=histogram&x=Sleep", "histogram"],
    ["/?dataset=weekday-sleep-hours&proc=boxplot&x=Sleep", "boxplot"],
    ["/?dataset=weekday-sleep-hours&proc=dotplot&x=Sleep", "dotplot"],
    ["/?dataset=fatal-crashes-by-day&proc=bar&x=Day", "bar"],
    ["/?dataset=fatal-crashes-by-day&proc=pie&x=Day", "pie"],
    ["/?dataset=state-education-and-income&proc=scatter&x=Bachelors&y=Income", "scatter"],
    ["/?dataset=state-education-and-income&proc=regression&x=Bachelors&y=Income", "regression"],
    ["/?dataset=weekday-sleep-hours&proc=qq&x=Sleep", "qq"],
    ["/?dataset=u-s-union-membership&proc=timeseries&x=UnionRatePct", "timeseries"],
  ];
  const graphMs: Record<string, number> = {};
  for (const [url, name] of graphs) {
    const t0 = Date.now();
    await page.goto(url);
    await expect(page.locator('svg[role="img"]').first()).toBeVisible({ timeout: 15_000 });
    graphMs[name] = Date.now() - t0;
  }

  await page.goto("/?dataset=weekday-sleep-hours");
  await expect(page.getByRole("grid")).toBeVisible();
  const interact0 = Date.now();
  await page.getByRole("button", { name: "Quick summary" }).click();
  await expect(page.getByRole("table", { name: /Summary measures/ })).toBeVisible();
  const interactMs = Date.now() - interact0;

  const record = {
    date: new Date().toISOString(),
    cpuThrottle: 6,
    network: "Slow 4G",
    browser: browser.browserType().name(),
    coldMs,
    warmMs,
    nhtsMs,
    graphMs,
    interactMs,
  };
  writeFileSync("benchmark-low-end.json", JSON.stringify(record, null, 2));

  expect(coldMs, "cold first usable").toBeLessThan(3000);
  expect(interactMs, "summary interaction").toBeLessThan(300);
  for (const [name, ms] of Object.entries(graphMs)) {
    expect(ms, `${name} graph`).toBeLessThan(3000);
  }
});
