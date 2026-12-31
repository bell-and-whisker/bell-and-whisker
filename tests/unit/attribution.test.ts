import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const text = readFileSync(new URL("../../datasets/ATTRIBUTION.md", import.meta.url), "utf8");

describe("dataset attribution", () => {
  it("does not call outside video extracts course-authored", () => {
    expect(text).not.toMatch(/course-authored teaching extracts/i);
    expect(text).toMatch(/NHANES/);
    expect(text).toMatch(/General Social Survey/);
    expect(text).toMatch(/Fatality Analysis Reporting System/);
    expect(text).toMatch(/chickwts/);
    expect(text).toMatch(/bike-share-temperature-and-rentals\.csv` is an illustrative/);
  });

  it("marks unconfirmed licenses as under review instead of CC BY 4.0", () => {
    for (const file of [
      "lab-measles-vaccine-coverage-by-country.csv",
      "health-spending-and-life-expectancy.csv",
      "capital-bikeshare-rides.csv",
      "u-s-union-membership.csv",
      "happiness-by-age-group.csv",
      "chick-weights-by-feed.csv",
      "lab-household-wealth-shares.csv",
    ]) {
      const row = text.split("\n").find((line) => line.includes(`\`${file}\``));
      expect(row, file).toBeTruthy();
      expect(row).toMatch(/license under review/);
      expect(row).not.toMatch(/CC BY 4\.0/);
    }
  });
});
