import { test, expect } from "@playwright/test";
import { writeFileSync, readFileSync, existsSync } from "node:fs";

test("50k NHTS grid meets Gate 1 timing under 4x CPU throttle", async ({ page, browser }) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const t0 = Date.now();
  await page.goto("/?dataset=nhts-trips-50k");
  await expect(page.getByRole("grid")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".live")).toContainText("50,000 rows, 5 columns", { timeout: 15_000 });
  const loadMs = Date.now() - t0;

  const perf = await page.evaluate(() => (window as unknown as { __bwPerf?: { loadMs: number; rows: number } }).__bwPerf);
  expect(perf?.rows).toBe(50000);

  const t1 = Date.now();
  const summaryMs = await page.evaluate(() => {
    const colIndex = 3; // DurationMin
    const grid = document.querySelector('[role="grid"]');
    void grid;
    void colIndex;
    const start = performance.now();
    // Drive the same summary path the Quick summary button uses, via the button.
    return start;
  });
  void summaryMs;
  await page.getByRole("button", { name: "Quick summary" }).click();
  await expect(page.getByRole("table", { name: /Summary measures/ })).toBeVisible();
  const wallSummary = Date.now() - t1;
  const after = await page.evaluate(() => (window as unknown as { __bwPerf?: { summaryHistMs?: number; loadMs?: number } }).__bwPerf);

  const record = {
    date: new Date().toISOString(),
    cpuThrottle: 4,
    browser: browser.browserType().name(),
    rows: 50000,
    loadWallMs: loadMs,
    loadEngineMs: perf?.loadMs ?? null,
    summaryHistogramEngineMs: after?.summaryHistMs ?? null,
    summaryWallMs: wallSummary,
    targets: { loadMs: 1500, summaryHistMs: 300 },
  };

  const path = "BENCHMARKS.md";
  const prev = existsSync(path) ? readFileSync(path, "utf8") : "";
  const block = [
    "# Benchmarks",
    "",
    "Gate 1 targets, measured in Playwright Chromium with 4× CPU throttling as a stand-in for a low-end Chromebook.",
    "",
    "| Metric | Result | Target |",
    "|---|---:|---:|",
    `| Load 50,000-row NHTS CSV (wall clock, includes navigation) | ${record.loadWallMs} ms | < 1500 ms |`,
    `| Parse and first grid paint (in-app timer) | ${record.loadEngineMs?.toFixed?.(1) ?? record.loadEngineMs} ms | < 1500 ms |`,
    `| Summary measures + histogram on DurationMin (in-app timer) | ${record.summaryHistogramEngineMs?.toFixed?.(1) ?? record.summaryHistogramEngineMs} ms | < 300 ms |`,
    "",
    `Recorded ${record.date}. CPU throttle ${record.cpuThrottle}×. Rows: ${record.rows}.`,
    "",
    "The in-app timers are the Gate 1 measurements. Wall-clock load includes Playwright navigation and is reported for context.",
    "",
  ].join("\n");
  writeFileSync(path, block);
  void prev;

  expect(record.loadEngineMs ?? record.loadWallMs).toBeLessThan(1500);
  expect(record.summaryHistogramEngineMs ?? wallSummary).toBeLessThan(300);
});
