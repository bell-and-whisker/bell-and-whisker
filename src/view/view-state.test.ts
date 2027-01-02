import { describe, expect, it } from "vitest";
import type { InferenceCard } from "../ui/InferencePanel";
import { initialView, viewHeading, viewReducer } from "./view-state";

const inference = { title: "One Mean" } as InferenceCard;

describe("view-state reducer", () => {
  it("drops inference results when a later analysis notice takes the panel", () => {
    const withInference = viewReducer(initialView, {
      type: "show-analysis",
      result: { kind: "notice", title: "One Mean", message: "One Mean" },
      inference,
    });
    const afterCoins = viewReducer(withInference, {
      type: "show-analysis",
      result: { kind: "notice", title: "Coin Flips", message: "20 trials added." },
    });
    expect(afterCoins).toEqual({
      kind: "analysis",
      result: { kind: "notice", title: "Coin Flips", message: "20 trials added." },
      inference: null,
    });
    expect(viewHeading(afterCoins)).toBe("Coin Flips");
  });

  it("drops analysis state when the probability calculator opens", () => {
    const withInference = viewReducer(initialView, {
      type: "show-analysis",
      result: { kind: "notice", title: "One Mean", message: "One Mean" },
      inference,
    });
    const probability = viewReducer(withInference, {
      type: "show-probability",
      proc: "normal",
      title: "Normal Distribution",
    });
    expect(probability).toEqual({ kind: "probability", proc: "normal", title: "Normal Distribution" });
    expect("inference" in probability).toBe(false);
  });

  it("patches only the live analysis result", () => {
    const analysis = viewReducer(initialView, {
      type: "show-analysis",
      result: { kind: "histogram", title: "Histogram", column: "Sleep" },
    });
    const patched = viewReducer(analysis, {
      type: "patch-analysis",
      result: { kind: "histogram", title: "Histogram", column: "Sleep", binWidth: 2 },
    });
    expect(patched.kind === "analysis" && patched.result.binWidth).toBe(2);
    const probability = viewReducer(patched, { type: "show-probability", proc: "t", title: "t Distribution" });
    expect(viewReducer(probability, { type: "patch-analysis", result: { kind: "summary", title: "Summary Measures" } })).toEqual(probability);
  });
});
