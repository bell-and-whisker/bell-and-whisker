import { interpretResult } from "../results/templates";
import { interpretationFromCard, type InterpretationSource } from "../results/from-card";
import type { ProcedureResult } from "../results/types";

export interface ExplainableCard extends InterpretationSource {
  interpretation?: ProcedureResult;
  intervalRows?: Array<Array<string | number>>;
}

function intervalEnds(card: ExplainableCard): { lower?: number; upper?: number } {
  if (card.lower != null || card.upper != null) return { lower: card.lower, upper: card.upper };
  const row = card.intervalRows?.[0];
  if (!row) return {};
  const lower = typeof row[0] === "number" ? row[0] : undefined;
  const upper = typeof row[1] === "number" ? row[1] : undefined;
  return { lower, upper };
}

/** Interpretation templates read only the typed result stored on the card. */
export function explainCard(card: ExplainableCard, digits: number, language: "en" | "es" = "en"): string[] {
  const ends = intervalEnds(card);
  const result = card.interpretation ?? interpretationFromCard({ ...card, ...ends });
  return interpretResult({ ...result, digits, language });
}
