import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const identity = new Set([
  "name", "sortable name", "id", "user id", "sis id", "sisid", "sis user id",
  "sis login id", "login id", "email", "section", "section id", "section sis id",
]);

function headers(text) {
  const line = text.split(/\r?\n/, 1)[0] ?? "";
  return line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "").toLowerCase().replace(/[_-]+/g, " "));
}

export function looksLikeCanvasExport(text) {
  const cells = headers(text);
  const hits = cells.filter((cell) => identity.has(cell) || cell.includes("email") || cell.startsWith("sis "));
  return hits.length >= 2;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = execFileSync("git", ["ls-files", "*.csv"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const blocked = [];
  for (const file of files) {
    if (file.startsWith("tests/fixtures/")) continue;
    if (looksLikeCanvasExport(readFileSync(file, "utf8"))) blocked.push(file);
  }
  if (blocked.length) {
    console.error("Committed CSV files look like Canvas exports:");
    for (const file of blocked) console.error(`- ${file}`);
    process.exit(1);
  }
  console.log(`Checked ${files.length} committed CSV files. No Canvas export headers outside tests/fixtures.`);
}
