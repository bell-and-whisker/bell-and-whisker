import { describe, expect, it } from "vitest";
import { assetUrl } from "../../src/base-url";

describe("asset URLs", () => {
  it("prefixes public files with the Vite base path", () => {
    expect(assetUrl("datasets/manifest.json")).toBe(`${import.meta.env.BASE_URL}datasets/manifest.json`);
    expect(assetUrl("./sw.js")).toBe(`${import.meta.env.BASE_URL}sw.js`);
    expect(assetUrl("simulations/index.html")).toContain("simulations/index.html");
  });
});
