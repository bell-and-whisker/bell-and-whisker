import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const roots = ["src", "public", "docs", "README.md"];
const allow = new Set([
  "CHANGELOG.md",
  "datasets/ATTRIBUTION.md",
  "statcrunch-url-map.csv",
]);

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
    const text = readFileSync(file, "utf8");
    if (/statcrunch/i.test(text)) hits.push(rel);
  }
}
if (hits.length) {
  console.error("StatCrunch remains in user-facing files:");
  for (const hit of hits) console.error(`- ${hit}`);
  process.exit(1);
}
console.log("No StatCrunch names in src, public, README, or docs.");
