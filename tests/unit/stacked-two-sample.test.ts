import { describe, expect, it } from "vitest";
import { splitStacked } from "../../src/stats/conditions";
import { computeInference, type InferenceRecipe } from "../../src/ui/InferencePanel";

const columns = ["Wage", "Sex", "WomenWage", "MenWage"];
const rows = [
  ["10", "Women", "10", ""],
  ["12", "Women", "12", ""],
  ["14", "Women", "14", ""],
  ["20", "Men", "", "20"],
  ["22", "Men", "", "22"],
  ["30", "Men", "", "30"],
];

function recipe(partial: Partial<InferenceRecipe>): InferenceRecipe {
  return {
    proc: "two-means",
    mode: "data",
    column: "Wage",
    column2: "MenWage",
    group: "Sex",
    success: "",
    alt: "two",
    level: "0.95",
    nullValue: "0",
    pooled: false,
    useZ: false,
    sigma: "1",
    sigma2: "1",
    tukey: false,
    alpha: "0.05",
    summary: "",
    layout: "stacked",
    group1: "Women",
    group2: "Men",
    ...partial,
  };
}

describe("stacked two-sample data", () => {
  it("splits one value column by the chosen groups", () => {
    const split = splitStacked(columns, rows, "Wage", "Sex", "Women", "Men");
    expect(split.sample1).toEqual(["10", "12", "14"]);
    expect(split.sample2).toEqual(["20", "22", "30"]);
  });

  it("matches the same two-mean test computed from two columns", () => {
    const stacked = computeInference(recipe({}), columns, rows, ["Wage", "WomenWage", "MenWage"]);
    const unstacked = computeInference(recipe({
      layout: "columns",
      column: "WomenWage",
      column2: "MenWage",
    }), columns, rows, ["Wage", "WomenWage", "MenWage"]);
    expect(stacked.pValue).toBeCloseTo(unstacked.pValue, 10);
    expect(stacked.sampleRows[0]?.slice(1, 4)).toEqual(unstacked.sampleRows[0]?.slice(1, 4));
    expect(stacked.sampleRows[1]?.slice(1, 4)).toEqual(unstacked.sampleRows[1]?.slice(1, 4));
  });

  it("matches a two-proportion test from stacked Yes/No values", () => {
    const propColumns = ["Over100k", "Sex"];
    const propRows = [
      ["Yes", "Women"],
      ["Yes", "Women"],
      ["No", "Women"],
      ["Yes", "Men"],
      ["No", "Men"],
      ["No", "Men"],
      ["No", "Men"],
    ];
    const card = computeInference(recipe({
      proc: "two-prop",
      column: "Over100k",
      group: "Sex",
      success: "Yes",
      group1: "Women",
      group2: "Men",
    }), propColumns, propRows, []);
    expect(card.sampleRows[0]).toEqual(["Sample 1", 3, 2, 2 / 3]);
    expect(card.sampleRows[1]).toEqual(["Sample 2", 4, 1, 0.25]);
  });
});
