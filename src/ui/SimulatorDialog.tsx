import { useState } from "react";
import { ModalDialog } from "./ModalDialog";
import type { CardOptions, CoinOptions, DiceOptions, SimKind } from "../stats/trial-sims";
import { t } from "../i18n/runtime";
import { Phrase } from "../i18n/Phrase";

export interface SimulatorRequest {
  kind: SimKind;
  seedText: string;
  coins?: CoinOptions;
  dice?: DiceOptions;
  cards?: CardOptions;
}

const TITLES: Record<SimKind, string> = {
  coins: "Coin Flips",
  dice: "Dice Rolls",
  cards: "Card Draws",
};

export function SimulatorDialog(props: {
  kind: SimKind;
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onRun: (request: SimulatorRequest) => void;
}) {
  const [coins, setCoins] = useState("1");
  const [trials, setTrials] = useState("100");
  const [pHeads, setPHeads] = useState("0.5");
  const [includeProportion, setIncludeProportion] = useState(false);
  const [dice, setDice] = useState("1");
  const [sides, setSides] = useState("6");
  const [includeExtremes, setIncludeExtremes] = useState(false);
  const [cards, setCards] = useState("1");
  const [replace, setReplace] = useState(false);
  const [seedText, setSeedText] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <ModalDialog labelledBy="sim-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="sim-h">{t(TITLES[props.kind])}</h2>
      {props.kind === "coins" && (
        <>
          <div className="field">
            <label htmlFor="coin-count">{t("Number of coins")}</label>
            <input id="coin-count" inputMode="numeric" value={coins} onChange={(e) => setCoins(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="coin-p">{t("P(heads)")}</label>
            <input id="coin-p" inputMode="decimal" value={pHeads} onChange={(e) => setPHeads(e.target.value)} />
          </div>
          <label className="check"><input type="checkbox" checked={includeProportion} onChange={(e) => setIncludeProportion(e.target.checked)} /> <Phrase text="Include proportion of heads" /></label>
        </>
      )}
      {props.kind === "dice" && (
        <>
          <div className="field">
            <label htmlFor="dice-count">{t("Number of dice")}</label>
            <input id="dice-count" inputMode="numeric" value={dice} onChange={(e) => setDice(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="dice-sides">{t("Sides")}</label>
            <select id="dice-sides" value={sides} onChange={(e) => setSides(e.target.value)}>
              {[4, 6, 8, 10, 12, 20].map((side) => <option key={side} value={side}>{side}</option>)}
            </select>
          </div>
          <label className="check"><input type="checkbox" checked={includeExtremes} onChange={(e) => setIncludeExtremes(e.target.checked)} /> <Phrase text="Include max and min" /></label>
        </>
      )}
      {props.kind === "cards" && (
        <>
          <div className="field">
            <label htmlFor="card-count">{t("Cards per draw")}</label>
            <input id="card-count" inputMode="numeric" value={cards} onChange={(e) => setCards(e.target.value)} />
          </div>
          <label className="check"><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> <Phrase text="Draw with replacement" /></label>
        </>
      )}
      <div className="field">
        <label htmlFor="sim-trials">{t("Number of trials")}</label>
        <input id="sim-trials" inputMode="numeric" value={trials} onChange={(e) => setTrials(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sim-seed">{t("Seed (optional)")}</label>
        <input id="sim-seed" inputMode="numeric" value={seedText} onChange={(e) => setSeedText(e.target.value)} />
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="btnrow dialog-actions">
        <button type="button" className="secondary" onClick={props.onClose}>{t("Cancel")}</button>
        <button
          type="button"
          onClick={() => {
            try {
              const trialCount = Number(trials);
              if (props.kind === "coins") {
                props.onRun({
                  kind: "coins",
                  seedText,
                  coins: { coins: Number(coins), trials: trialCount, pHeads: Number(pHeads), includeProportion },
                });
              } else if (props.kind === "dice") {
                props.onRun({
                  kind: "dice",
                  seedText,
                  dice: { dice: Number(dice), sides: Number(sides), trials: trialCount, includeExtremes },
                });
              } else {
                props.onRun({
                  kind: "cards",
                  seedText,
                  cards: { cards: Number(cards), trials: trialCount, replace },
                });
              }
            } catch (err) {
              setError(t(err instanceof Error ? err.message : "The simulation could not run."));
            }
          }}
        >
          {t("Run")}
        </button>
      </div>
    </ModalDialog>
  );
}
