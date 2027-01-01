import { mulberry32 } from "./rng";

export type SimKind = "coins" | "dice" | "cards";

export interface CoinOptions {
  coins: number;
  trials: number;
  pHeads: number;
  includeProportion: boolean;
}

export interface DiceOptions {
  dice: number;
  sides: number;
  trials: number;
  includeExtremes: boolean;
}

export interface CardOptions {
  cards: number;
  trials: number;
  replace: boolean;
}

export interface SimTable {
  columns: string[];
  rows: string[][];
}

const SUITS = [
  { symbol: "♥", name: "hearts" },
  { symbol: "♦", name: "diamonds" },
  { symbol: "♣", name: "clubs" },
  { symbol: "♠", name: "spades" },
] as const;

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
const RANK_NAMES: Record<string, string> = {
  A: "ace", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six",
  "7": "seven", "8": "eight", "9": "nine", "10": "ten", J: "jack", Q: "queen", K: "king",
};

export interface Card {
  label: string;
  suit: string;
  rank: string;
  spoken: string;
}

export function standardDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        label: `${rank}${suit.symbol}`,
        suit: suit.name,
        rank,
        spoken: `${RANK_NAMES[rank]} of ${suit.name}`,
      });
    }
  }
  return deck;
}

export function spokenCard(value: string): string | null {
  const match = value.trim().match(/^([2-9]|10|[AJQK])([♥♦♣♠])$/);
  if (!match) return null;
  const suit = SUITS.find((entry) => entry.symbol === match[2]);
  if (!suit) return null;
  return `${RANK_NAMES[match[1]]} of ${suit.name}`;
}

function clampInt(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${label} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

export function simulateCoins(options: CoinOptions, rand: () => number): SimTable {
  const coins = clampInt(options.coins, 1, 10, "Number of coins");
  const trials = clampInt(options.trials, 1, 10000, "Number of trials");
  if (!(options.pHeads >= 0 && options.pHeads <= 1)) throw new Error("P(heads) must be between 0 and 1.");
  const columns = [
    ...Array.from({ length: coins }, (_, i) => `coin_${i + 1}`),
    "heads",
    ...(options.includeProportion ? ["prop_heads"] : []),
  ];
  const rows = Array.from({ length: trials }, () => {
    const flips = Array.from({ length: coins }, () => (rand() < options.pHeads ? "H" : "T"));
    const heads = flips.filter((flip) => flip === "H").length;
    return options.includeProportion ? [...flips, String(heads), String(heads / coins)] : [...flips, String(heads)];
  });
  return { columns, rows };
}

export function simulateDice(options: DiceOptions, rand: () => number): SimTable {
  const dice = clampInt(options.dice, 1, 6, "Number of dice");
  const trials = clampInt(options.trials, 1, 10000, "Number of trials");
  if (![4, 6, 8, 10, 12, 20].includes(options.sides)) throw new Error("Sides must be 4, 6, 8, 10, 12, or 20.");
  const columns = [
    ...Array.from({ length: dice }, (_, i) => `die_${i + 1}`),
    "sum",
    ...(options.includeExtremes ? ["max", "min"] : []),
  ];
  const rows = Array.from({ length: trials }, () => {
    const rolls = Array.from({ length: dice }, () => 1 + Math.floor(rand() * options.sides));
    const sum = rolls.reduce((total, roll) => total + roll, 0);
    const cells = rolls.map(String);
    cells.push(String(sum));
    if (options.includeExtremes) cells.push(String(Math.max(...rolls)), String(Math.min(...rolls)));
    return cells;
  });
  return { columns, rows };
}

function drawCards(deck: Card[], count: number, replace: boolean, rand: () => number): Card[] {
  if (replace) return Array.from({ length: count }, () => deck[Math.floor(rand() * deck.length)]);
  const pool = deck.slice();
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(rand() * (pool.length - i));
    const swap = pool[i];
    pool[i] = pool[j];
    pool[j] = swap;
    drawn.push(pool[i]);
  }
  return drawn;
}

export function simulateCards(options: CardOptions, rand: () => number): SimTable {
  const cards = clampInt(options.cards, 1, 13, "Cards per draw");
  const trials = clampInt(options.trials, 1, 10000, "Number of trials");
  const deck = standardDeck();
  const columns = [
    ...Array.from({ length: cards }, (_, i) => [`card_${i + 1}`, `card_${i + 1}_suit`, `card_${i + 1}_rank`]).flat(),
    "hearts",
    "face_cards",
    "aces",
    "pair",
  ];
  const rows = Array.from({ length: trials }, () => {
    const drawn = drawCards(deck, cards, options.replace, rand);
    const cells = drawn.flatMap((card) => [card.label, card.suit, card.rank]);
    const hearts = drawn.filter((card) => card.suit === "hearts").length;
    const faces = drawn.filter((card) => card.rank === "J" || card.rank === "Q" || card.rank === "K").length;
    const aces = drawn.filter((card) => card.rank === "A").length;
    const ranks = new Map<string, number>();
    for (const card of drawn) ranks.set(card.rank, (ranks.get(card.rank) ?? 0) + 1);
    const pair = [...ranks.values()].some((count) => count >= 2) ? "Yes" : "No";
    return [...cells, String(hearts), String(faces), String(aces), pair];
  });
  return { columns, rows };
}

export function diceSumProbability(dice: number, sides: number, target: number): number {
  let ways = Array.from({ length: target + 1 }, () => 0);
  ways[0] = 1;
  for (let d = 0; d < dice; d++) {
    const next = Array.from({ length: target + 1 }, () => 0);
    for (let sum = 0; sum <= target; sum++) {
      if (!ways[sum]) continue;
      for (let face = 1; face <= sides; face++) {
        if (sum + face <= target) next[sum + face] += ways[sum];
      }
    }
    ways = next;
  }
  return ways[target] / sides ** dice;
}

export function seededRandom(seed: number): () => number {
  return mulberry32(seed);
}

export function resolveSeed(seedText: string): number {
  const trimmed = seedText.trim();
  if (!trimmed) return (Date.now() >>> 0) || 1;
  const seed = Number(trimmed);
  if (!Number.isInteger(seed) || seed < 0) throw new Error("Seed must be a whole number, or blank.");
  return seed >>> 0;
}
