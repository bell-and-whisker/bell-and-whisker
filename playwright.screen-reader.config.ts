import { defineConfig, devices } from "@playwright/test";
import { withGuidepup } from "@guidepup/playwright";

const browser = process.env.SR_BROWSER === "webkit" ? "webkit" : "chromium";

export default withGuidepup(
  defineConfig({
    testDir: "tests/screen-reader",
    testMatch: process.env.SR_READER === "voiceover"
      ? "voiceover.spec.ts"
      : process.env.SR_LANG === "es"
        ? "nvda-es.spec.ts"
        : "nvda.spec.ts",
    fullyParallel: false,
    workers: 1,
    retries: 2,
    reporter: [["list"], ["json", { outputFile: "screen-reader-transcripts/results.json" }]],
    timeout: 240_000,
    use: {
      baseURL: "http://127.0.0.1:4173",
      trace: "on-first-retry",
      ...(browser === "webkit" ? devices["Desktop Safari"] : devices["Desktop Chrome"]),
    },
    webServer: {
      command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4173",
      url: "http://127.0.0.1:4173",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  }),
);
