import { describe, expect, it } from "vitest";
import { interpretResult } from "./templates";
import { interpretationFromCard } from "./from-card";

describe("typed interpretation templates", () => {
  it("reads labels and interval ends from the typed result only", () => {
    const result = interpretationFromCard({
      title: "One Mean",
      variable: "Sleep",
      alpha: 0.05,
      pValue: 0.02,
      lower: 6.1,
      upper: 8.4,
      recipe: {
        proc: "one-mean",
        column: "Sleep",
        column2: "",
        group: "",
        success: "",
        alt: "two",
        level: "0.95",
        nullValue: "7",
        mode: "data",
      },
    });
    const lines = interpretResult({ ...result, digits: 1, language: "en" });
    expect(lines[0]).toBe("We are 95% confident the mean Sleep is between 6.1 and 8.4.");
    expect(lines.join(" ")).toContain("We reject H₀.");
  });

  it("writes the Spanish one-mean interval from the same typed result", () => {
    const lines = interpretResult({
      proc: "one-mean",
      variable: "Sleep",
      level: 0.95,
      alpha: 0.05,
      lower: 6.1,
      upper: 8.4,
      digits: 1,
      language: "es",
    });
    expect(lines[0]).toContain("Tenemos un 95% de confianza");
    expect(lines[0]).toContain("Sleep");
  });
});
