import { describe, expect, it } from "vitest";
import { chiSquareGof } from "../../src/stats/inference";
import { seededRandom, simulateCards, simulateCoins, simulateDice, spokenCard } from "../../src/stats/trial-sims";

describe("trial simulators", () => {
  it("matches a fair coin, a fair die, and heart draws with a seeded chi-square check", () => {
    const coins = simulateCoins({ coins: 1, trials: 4000, pHeads: 0.5, includeProportion: false }, seededRandom(2027));
    const heads = coins.rows.filter((row) => row[0] === "H").length;
    const coinFit = chiSquareGof([heads, 4000 - heads], [0.5, 0.5]);
    expect(coinFit.pValue).toBeGreaterThan(0.001);

    const dice = simulateDice({ dice: 1, sides: 6, trials: 6000, includeExtremes: true }, seededRandom(11));
    const faces = [1, 2, 3, 4, 5, 6].map((face) => dice.rows.filter((row) => row[0] === String(face)).length);
    expect(chiSquareGof(faces).pValue).toBeGreaterThan(0.001);
    expect(dice.columns).toEqual(["die_1", "sum", "max", "min"]);

    const cards = simulateCards({ cards: 1, trials: 5200, replace: true }, seededRandom(99));
    const suits = ["hearts", "diamonds", "clubs", "spades"].map((suit) => cards.rows.filter((row) => row[1] === suit).length);
    expect(chiSquareGof(suits).pValue).toBeGreaterThan(0.001);
  });

  it("does not repeat a card within a draw without replacement", () => {
    const drawn = simulateCards({ cards: 5, trials: 200, replace: false }, seededRandom(7));
    for (const row of drawn.rows) {
      const labels = [row[0], row[3], row[6], row[9], row[12]];
      expect(new Set(labels).size).toBe(5);
    }
    const replaced = simulateCards({ cards: 8, trials: 80, replace: true }, seededRandom(3));
    expect(replaced.rows.some((row) => {
      const labels = [0, 3, 6, 9, 12, 15, 18, 21].map((index) => row[index]);
      return new Set(labels).size < labels.length;
    })).toBe(true);
  });

  it("speaks a card label as rank of suit", () => {
    expect(spokenCard("Q♥")).toBe("queen of hearts");
    expect(spokenCard("10♦")).toBe("ten of diamonds");
  });
});
