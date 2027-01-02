import { describe, expect, it } from "vitest";
import { spokenMath } from "../../src/ui/stat-text";

describe("subscript speech", () => {
  it("speaks paired-difference symbols without reading an underscore", () => {
    expect(spokenMath("H₀: μ_d = 0")).toMatch(/mu d/);
    expect(spokenMath("s_d")).toMatch(/s d/);
    expect(spokenMath("H₀: μ_d = 0")).not.toMatch(/_/);
  });
});
