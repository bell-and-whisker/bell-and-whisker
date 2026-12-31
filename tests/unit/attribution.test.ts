import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = readFileSync(new URL("../../datasets/ATTRIBUTION.md", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../../docs/datasets.md", import.meta.url), "utf8");

describe("dataset attribution", () => {
  it("does not call outside video extracts course-authored", () => {
    expect(text).not.toMatch(/course-authored teaching extracts/i);
    expect(text).toMatch(/NHANES/);
    expect(text).toMatch(/National Health Interview Survey/);
    expect(text).toMatch(/Fatality Analysis Reporting System/);
    expect(text).toMatch(/oat-yields-by-variety/);
    expect(text).toMatch(/bike-share-temperature-and-rentals\.csv` is an illustrative/);
  });

  it("keeps World Bank health spending under CC BY 4.0", () => {
    expect(catalog).toMatch(/health-spending-and-life-expectancy/);
    expect(catalog).toMatch(/CC BY 4.0/);
    expect(text).toMatch(/CC BY 4.0/);
  });

  it("records the remaining citation-only license", () => {
    expect(text).toContain("Citation required");
    expect(text).not.toMatch(/chickwts/);
    expect(text).not.toMatch(/astrological-signs\.csv/);
    expect(catalog).toMatch(/lab-nis-mmr-coverage-by-state/);
    expect(catalog).toMatch(/dataset was replaced/);
  });

  it("documents the NHTS replacement as public domain", () => {
    expect(text).toMatch(/nhts-trips\.csv/);
    expect(text).toMatch(/nhts-trips-50k\.csv/);
    expect(text).toMatch(/nhts\.ornl\.gov\/downloads/);
    expect(text).not.toMatch(/capital-bikeshare-rides\.csv/);
    expect(catalog).toMatch(/nhts-trips/);
    expect(catalog).toMatch(/17 U\.S\.C\. §105/);
    expect(catalog).toMatch(/This dataset was replaced|dataset was replaced/);
  });
});
