import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);
const bundlePath = require.resolve("@guidepup/virtual-screen-reader/browser.js");
const bundle = readFileSync(bundlePath, "utf8");

declare global {
  interface Window {
    __virtual?: {
      start: (options?: { container: HTMLElement }) => Promise<void>;
      stop: () => Promise<void>;
      next: () => Promise<void>;
      spokenPhraseLog: () => Promise<string[]>;
      lastSpokenPhrase: () => Promise<string>;
      clearSpokenPhraseLog: () => Promise<void>;
    };
  }
}

export async function installVirtualScreenReader(page: Page) {
  await page.route("**/__bw-virtual-screen-reader.js", (route) =>
    route.fulfill({ body: bundle, contentType: "text/javascript" }),
  );
}

export async function startVirtualScreenReader(page: Page) {
  await page.evaluate(async () => {
    const mod = await import("/__bw-virtual-screen-reader.js");
    window.__virtual = mod.virtual;
    await mod.virtual.start({ container: document.body });
  });
}

export async function spokenLog(page: Page): Promise<string[]> {
  return page.evaluate(async () => window.__virtual?.spokenPhraseLog() ?? []);
}

export async function clearSpokenLog(page: Page) {
  await page.evaluate(async () => {
    await window.__virtual?.clearSpokenPhraseLog();
  });
}

export function spokenText(log: string[]): string {
  return log.join("\n");
}

export async function speakThrough(page: Page, limit = 120): Promise<string[]> {
  for (let i = 0; i < limit; i++) {
    const last = await page.evaluate(async () => {
      await window.__virtual?.next();
      return window.__virtual?.lastSpokenPhrase() ?? "";
    });
    if (last === "end of document") break;
  }
  return spokenLog(page);
}

export function expectPhrase(log: string[], pattern: RegExp, label: string) {
  const text = spokenText(log);
  if (!pattern.test(text)) {
    throw new Error(`Expected spoken phrase ${label} (${pattern}). Heard:\n${text}`);
  }
}
