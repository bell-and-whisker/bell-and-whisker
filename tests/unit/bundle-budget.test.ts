import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { budgetLimit, checkBudget, gzipBytes, measureInitialBundle } from "../../scripts/bundle-budget.mjs";

describe("bundle budget", () => {
  it("allows about 5 percent growth over the recorded main baseline", () => {
    expect(budgetLimit(156113, 0.05)).toBe(163918);
    const under = checkBudget({ totalGzipBytes: 163918 }, { baselineTotalGzipBytes: 156113, maxGrowth: 0.05, maxTotalGzipBytes: 163918 });
    const over = checkBudget({ totalGzipBytes: 163919 }, { baselineTotalGzipBytes: 156113, maxGrowth: 0.05, maxTotalGzipBytes: 163918 });
    expect(under.ok).toBe(true);
    expect(over.ok).toBe(false);
  });

  it("counts initial JS and CSS and ignores a dynamic chunk", () => {
    const dir = mkdtempSync(join(tmpdir(), "bw-budget-"));
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), `<script type="module" src="./assets/index.js"></script><link rel="stylesheet" href="./assets/index.css">`);
    writeFileSync(join(dir, "assets/index.js"), `import { n } from "./shared.js";\nvoid import("./lazy.js");\nconsole.log(n);\n`);
    writeFileSync(join(dir, "assets/shared.js"), `export const n = 1;\n`);
    writeFileSync(join(dir, "assets/lazy.js"), `export const later = "${"x".repeat(4000)}";\n`);
    writeFileSync(join(dir, "assets/index.css"), `body{color:#123}\n`);
    const measured = measureInitialBundle(dir);
    const names = measured.files.map((file) => file.file.split("/").pop()).sort();
    expect(names).toEqual(["index.css", "index.js", "shared.js"]);
    expect(measured.totalGzipBytes).toBe(
      gzipBytes(Buffer.from(`import { n } from "./shared.js";\nvoid import("./lazy.js");\nconsole.log(n);\n`))
      + gzipBytes(Buffer.from(`export const n = 1;\n`))
      + gzipBytes(Buffer.from(`body{color:#123}\n`)),
    );
  });
});
