import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const roots = ["src", "public", "docs", "datasets", "tests", "scripts", "README.md"];
const allow = new Set([
  "CHANGELOG.md",
  "scripts/check-names.mjs",
]);
const blocked = /statcrunch|pearson/i;

function walk(path, files = []) {
  const stat = statSync(path);
  if (stat.isDirectory()) {
    for (const name of readdirSync(path)) walk(join(path, name), files);
    return files;
  }
  files.push(path);
  return files;
}

const hits = [];
for (const root of roots) {
  for (const file of walk(root)) {
    const rel = relative(".", file);
    if (allow.has(rel)) continue;
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    if (blocked.test(text)) hits.push(rel);
  }
}
if (hits.length) {
  console.error("Blocked product names remain in checked files:");
  for (const hit of hits) console.error(`- ${hit}`);
  process.exit(1);
}
console.log("No blocked product names in src, public, docs, datasets, tests, scripts, or README.");
