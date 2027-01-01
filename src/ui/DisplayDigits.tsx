import { t } from "../i18n/runtime";

export function DisplayDigits({ digits, onDigits }: { digits: number; onDigits: (digits: number) => void }) {
  return (
    <div className="field digits-field">
      <label htmlFor="display-digits">{t("Display decimal places")}</label>
      <select id="display-digits" value={digits} onChange={(e) => onDigits(Number(e.target.value))}>
        <option value={2}>2</option>
        <option value={3}>3</option>
        <option value={4}>4</option>
        <option value={6}>6</option>
        <option value={-1}>{t("Unrounded")}</option>
      </select>
    </div>
  );
}
