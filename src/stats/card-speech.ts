const SUITS = [
  { symbol: "♥", name: "hearts" },
  { symbol: "♦", name: "diamonds" },
  { symbol: "♣", name: "clubs" },
  { symbol: "♠", name: "spades" },
] as const;

const RANK_NAMES: Record<string, string> = {
  A: "ace",
  J: "jack",
  Q: "queen",
  K: "king",
  "10": "ten",
  "9": "nine",
  "8": "eight",
  "7": "seven",
  "6": "six",
  "5": "five",
  "4": "four",
  "3": "three",
  "2": "two",
};

export function spokenCard(value: string): string | null {
  const match = value.trim().match(/^([2-9]|10|[AJQK])([♥♦♣♠])$/);
  if (!match) return null;
  const suit = SUITS.find((entry) => entry.symbol === match[2]);
  if (!suit) return null;
  return `${RANK_NAMES[match[1]]} of ${suit.name}`;
}
