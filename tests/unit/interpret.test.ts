import { describe, expect, it } from "vitest";
import { interpret, unitFor } from "../../src/stats/interpret";

describe("plain-language interpretations", () => {
  it("reads a unit from a known column suffix", () => {
    expect(unitFor("DurationMin")).toBe("minutes");
    expect(unitFor("DistanceMi")).toBe("miles");
    expect(unitFor("Sleep")).toBeNull();
  });

  it("writes a confidence sentence for each interval template", () => {
    expect(interpret({ kind: "one-mean", variable: "DurationMin", level: 0.95, alpha: 0.05, lower: 21.3, upper: 24.8, digits: 1 })[0])
      .toBe("We are 95% confident the mean DurationMin (minutes) is between 21.3 and 24.8.");
    expect(interpret({ kind: "one-prop", variable: "Mode", success: "Walk", level: 0.95, alpha: 0.05, lower: 0.2, upper: 0.4, digits: 2 })[0])
      .toContain("proportion of Walk");
    expect(interpret({ kind: "two-means", variable: "Sleep", variable2: "Group", level: 0.9, alpha: 0.05, lower: -1, upper: 2, digits: 1 })[0])
      .toContain("90% confident");
    expect(interpret({ kind: "paired", variable: "Before − After", level: 0.95, alpha: 0.05, lower: 0.2, upper: 1.4, digits: 1 })[0])
      .toContain("mean difference");
    expect(interpret({ kind: "two-prop", variable: "A", variable2: "B", level: 0.95, alpha: 0.05, lower: -0.1, upper: 0.2, digits: 2 })[0])
      .toContain("difference in proportions");
    expect(interpret({ kind: "slope", variable: "Hours", variable2: "Score", level: 0.95, alpha: 0.05, lower: 1.2, upper: 3.4, digits: 1 })[0])
      .toContain("slope of Score on Hours (hours)");
  });

  it("uses reject or fail to reject, and never says accept or proves", () => {
    const kinds = ["one-mean", "one-prop", "two-means", "paired", "two-prop", "gof", "independence", "anova", "slope"] as const;
    for (const kind of kinds) {
      const reject = interpret({ kind, variable: "X", variable2: "Y", level: 0.95, alpha: 0.05, pValue: 0.01, nullValue: 0, alternative: "two" }).join(" ");
      const fail = interpret({ kind, variable: "X", variable2: "Y", level: 0.95, alpha: 0.05, pValue: 0.2, nullValue: 0, alternative: "two" }).join(" ");
      expect(reject).toContain("We reject H₀.");
      expect(fail).toContain("We fail to reject H₀.");
      expect(reject.toLowerCase()).not.toContain("accept");
      expect(fail.toLowerCase()).not.toContain("accept");
      expect(reject.toLowerCase()).not.toContain("prove");
      expect(fail.toLowerCase()).not.toContain("prove");
    }
  });

  it("keeps unrounded interval and P-value text", () => {
    const lines = interpret({ kind: "one-mean", variable: "Sleep", level: 0.95, alpha: 0.05, lower: 6.123456, upper: 8.234567, pValue: 0.04550026, nullValue: 8, alternative: "two", digits: -1 });
    expect(lines.join(" ")).toContain("6.123456");
    expect(lines.join(" ")).toContain("0.04550026");
  });

  it("writes the one-mean sentences in Spanish", () => {
    const lines = interpret({ kind: "one-mean", variable: "Sleep", level: 0.95, alpha: 0.05, lower: 6.1, upper: 8.2, pValue: 0.2, nullValue: 8, alternative: "two", digits: 1, language: "es" });
    expect(lines[0]).toContain("media de Sleep");
    expect(lines[1]).toContain("No rechazamos H₀");
    expect(lines.join(" ").toLowerCase()).not.toContain("aceptar");
  });

  it("states the sample correlation", () => {
    expect(interpret({ kind: "correlation", variable: "Hours", variable2: "Score", level: 0.95, alpha: 0.05, r: 0.62, digits: 2 })[0])
      .toBe("The sample correlation between Hours (hours) and Score is r = 0.62.");
  });
});
