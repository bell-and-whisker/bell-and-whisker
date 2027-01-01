import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../src/stats/rng";

describe("seeded simulation draws", () => {
  it("replays the same sequence from the same seed", () => {
    const a = mulberry32(2027);
    const b = mulberry32(2027);
    const left = Array.from({ length: 20 }, () => a());
    const right = Array.from({ length: 20 }, () => b());
    expect(left).toEqual(right);
    const other = mulberry32(2028);
    expect(other()).not.toBe(left[0]);
  });

  it("converges toward the fair-coin probability", () => {
    const rand = mulberry32(11);
    let heads = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) if (rand() < 0.5) heads += 1;
    expect(Math.abs(heads / n - 0.5)).toBeLessThan(0.02);
  });

  it("converges toward a biased coin and a fair die", () => {
    const rand = mulberry32(99);
    let heads = 0;
    const n = 30000;
    for (let i = 0; i < n; i++) if (rand() < 0.3) heads += 1;
    expect(Math.abs(heads / n - 0.3)).toBeLessThan(0.02);
    let sixes = 0;
    for (let i = 0; i < n; i++) if (Math.floor(rand() * 6) === 5) sixes += 1;
    expect(Math.abs(sixes / n - 1 / 6)).toBeLessThan(0.02);
  });
});
