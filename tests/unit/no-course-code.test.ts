import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["src", "public", "docs"];
const SKIP = new Set(["node_modules", "dist"]);

function filesUnder(dir: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...filesUnder(path));
    else found.push(path);
  }
  return found;
}

describe("course code", () => {
  it("does not use C1000 in src, public, or docs", () => {
    const hits: string[] = [];
    for (const root of ROOTS) {
      for (const file of filesUnder(root)) {
        const text = readFileSync(file, "utf8");
        if (text.includes("C1000")) hits.push(file);
      }
    }
    expect(hits, "Remove C1000 and use Introduction to Statistics.").toEqual([]);
  });
});
