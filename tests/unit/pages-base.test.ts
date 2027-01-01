import { describe, expect, it } from "vitest";
import { pagesBase } from "../../scripts/pages-base";

describe("Pages base path", () => {
  it("keeps local builds relative", () => {
    expect(pagesBase({})).toBe("./");
  });

  it("defaults the Pages build to the project path", () => {
    expect(pagesBase({ GITHUB_PAGES: "true" })).toBe("/bell-and-whisker/");
  });

  it("serves a custom domain from the site root", () => {
    expect(pagesBase({ GITHUB_PAGES: "true", PAGES_BASE: "/" })).toBe("/");
  });

  it("normalizes a project path", () => {
    expect(pagesBase({ GITHUB_PAGES: "true", PAGES_BASE: "bell-and-whisker" })).toBe("/bell-and-whisker/");
  });
});
