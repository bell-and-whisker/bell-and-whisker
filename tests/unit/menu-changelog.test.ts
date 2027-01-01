import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MENUS } from "../../src/ui/menus";

function labelLines(): string[] {
  return MENUS.flatMap((menu) => [
    menu.label,
    ...menu.items.map((item) => `${menu.label} > ${item.label}`),
  ]);
}

function fingerprint(lines: string[]): string {
  return createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 16);
}

describe("menu label changelog", () => {
  it("lists every current menu path and records the label fingerprint", () => {
    const lines = labelLines();
    const paths = readFileSync("docs/menu-paths.md", "utf8");
    const changelog = readFileSync("CHANGELOG.md", "utf8");
    for (const menu of MENUS) {
      expect(paths).toContain(`## ${menu.label}`);
      for (const item of menu.items) {
        expect(paths).toContain(`- ${menu.label} > ${item.label}`);
      }
    }
    const digest = fingerprint(lines);
    expect(changelog, "Update CHANGELOG.md when a menu or procedure label changes.").toContain(`Label fingerprint: \`${digest}\``);
    for (const line of lines) expect(changelog).toContain(`- ${line}`);
  });
});
