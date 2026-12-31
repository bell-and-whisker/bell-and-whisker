import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = readFileSync(new URL("../../datasets/ATTRIBUTION.md", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../../docs/datasets.md", import.meta.url), "utf8");

describe("dataset attribution", () => {
  it("does not call outside video extracts course-authored", () => {
    expect(text).not.toMatch(/course-authored teaching extracts/i);
    expect(text).toMatch(/NHANES/);
    expect(text).toMatch(/General Social Survey/);
    expect(text).toMatch(/Fatality Analysis Reporting System/);
    expect(text).toMatch(/chickwts/);
    expect(text).toMatch(/bike-share-temperature-and-rentals\.csv` is an illustrative/);
  });

  it("keeps WHO measles data under the WHO license", () => {
    expect(text).toMatch(/CC BY-NC-SA 3.0 IGO/);
    expect(catalog).toMatch(/lab-measles-vaccine-coverage-by-country/);
    expect(catalog).toMatch(/Not relicensed as CC BY 4.0/);
  });

  it("records the unresolved third-party licenses", () => {
    for (const phrase of [
      "Capital Bikeshare Data License Agreement",
      "Citation required",
      "GSS citation required",
      "extract license not settled",
    ]) {
      expect(text).toContain(phrase);
    }
  });
});
