import { describe, expect, it } from "vitest";
import { dotplotPreset, dotplotStats, OUTLIER_PRESETS, scatterFit, scatterPreset } from "../../src/stats/outlier-sim";

describe("outlier demo presets", () => {
  it("rebuilds the same preset from its seed", () => {
    const preset = OUTLIER_PRESETS[0]!;
    expect(dotplotPreset(preset)).toEqual(dotplotPreset(preset));
    expect(scatterPreset(preset).x).toEqual(scatterPreset(preset).x);
    expect(scatterPreset(preset).startX).toBe(scatterPreset(preset).xMax);
  });

  it("moves the mean more than the median when the outlier moves", () => {
    const preset = dotplotPreset(OUTLIER_PRESETS[0]!);
    const near = dotplotStats([...preset.fixed, preset.start]);
    const far = dotplotStats([...preset.fixed, preset.max]);
    expect(Math.abs(far.mean - near.mean)).toBeGreaterThan(Math.abs(far.median - near.median));
  });

  it("updates the fitted line when the movable point moves", () => {
    const preset = scatterPreset(OUTLIER_PRESETS[0]!);
    const base = scatterFit([...preset.x, preset.startX], [...preset.y, preset.startY]);
    const moved = scatterFit([...preset.x, preset.startX], [...preset.y, preset.yMax]);
    expect(moved.slope).not.toBeCloseTo(base.slope, 3);
    expect(moved.r).not.toBeCloseTo(base.r, 3);
  });
});
