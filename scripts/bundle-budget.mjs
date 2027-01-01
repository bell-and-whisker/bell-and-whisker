import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function gzipBytes(buffer) {
  return gzipSync(buffer, { level: 9 }).length;
}

function assetPath(distDir, href) {
  const clean = href.replace(/^\.\//, "").split("?")[0];
  return resolve(distDir, clean);
}

function htmlRefs(html) {
  const refs = [];
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const tag = match[0];
    const rel = /\brel="([^"]+)"/i.exec(tag)?.[1] ?? "";
    const href = /\b(?:src|href)="([^"]+)"/i.exec(tag)?.[1];
    if (!href || !/\.(?:js|css)$/.test(href.split("?")[0])) continue;
    if (tag.startsWith("<script") || /\bstylesheet\b/i.test(rel) || /\bmodulepreload\b/i.test(rel)) refs.push(href);
  }
  return refs;
}

function staticJsImports(source) {
  const found = new Set();
  for (const match of source.matchAll(/(?:from|import)\s*["'](\.\/[^"']+\.js)["']/g)) found.add(match[1]);
  for (const match of source.matchAll(/from\s*["'](\.\/[^"']+\.js)["']/g)) found.add(match[1]);
  return [...found];
}

/** Initial JS and CSS: files named by index.html, plus static imports of those scripts. Dynamic import() chunks are excluded. */
export function measureInitialBundle(distDir) {
  const html = readFileSync(resolve(distDir, "index.html"), "utf8");
  const queue = htmlRefs(html).map((href) => assetPath(distDir, href));
  const seen = new Set();
  const files = [];
  while (queue.length) {
    const file = queue.pop();
    if (!file || seen.has(file)) continue;
    seen.add(file);
    const raw = readFileSync(file);
    const gzip = gzipBytes(raw);
    files.push({ file, rawBytes: raw.length, gzipBytes: gzip, kind: file.endsWith(".css") ? "css" : "js" });
    if (file.endsWith(".js")) {
      const source = raw.toString("utf8");
      for (const spec of staticJsImports(source)) queue.push(resolve(dirname(file), spec));
    }
  }
  const jsGzipBytes = files.filter((entry) => entry.kind === "js").reduce((sum, entry) => sum + entry.gzipBytes, 0);
  const cssGzipBytes = files.filter((entry) => entry.kind === "css").reduce((sum, entry) => sum + entry.gzipBytes, 0);
  return { files, jsGzipBytes, cssGzipBytes, totalGzipBytes: jsGzipBytes + cssGzipBytes };
}

export function budgetLimit(baselineTotalGzipBytes, maxGrowth) {
  return Math.floor(baselineTotalGzipBytes * (1 + maxGrowth));
}

export function checkBudget(measurement, budget) {
  const limit = budget.maxTotalGzipBytes ?? budgetLimit(budget.baselineTotalGzipBytes, budget.maxGrowth);
  return {
    ok: measurement.totalGzipBytes <= limit,
    limit,
    measurement,
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const distDir = resolve(root, "dist");
  const budget = JSON.parse(readFileSync(resolve(root, "bundle-budget.json"), "utf8"));
  const measurement = measureInitialBundle(distDir);
  const result = checkBudget(measurement, budget);
  const lines = [
    `Initial JS gzip: ${measurement.jsGzipBytes} bytes`,
    `Initial CSS gzip: ${measurement.cssGzipBytes} bytes`,
    `Initial JS+CSS gzip: ${measurement.totalGzipBytes} bytes`,
    `Baseline from ${budget.recordedFrom}: ${budget.baselineTotalGzipBytes} bytes`,
    `Limit (${Math.round(budget.maxGrowth * 100)}% growth): ${result.limit} bytes`,
  ];
  console.log(lines.join("\n"));
  if (!result.ok) {
    console.error(`Initial JS+CSS gzip ${measurement.totalGzipBytes} exceeds the budget of ${result.limit} bytes.`);
    process.exit(1);
  }
}
