import { formatDisplay, formatPValue, roundHalfUp } from "../format/number";
import type { ProcedureResult } from "./types";

const UNIT_SUFFIX: Array<[RegExp, string]> = [
  [/Min$/i, "minutes"],
  [/Hours?$/i, "hours"],
  [/Mi$/i, "miles"],
  [/Km$/i, "kilometers"],
  [/Pct$/i, "percent"],
  [/Lbs?$/i, "pounds"],
  [/Kg$/i, "kilograms"],
];

export function unitFor(name: string): string | null {
  for (const [pattern, unit] of UNIT_SUFFIX) {
    if (pattern.test(name.trim())) return unit;
  }
  return null;
}

function named(name: string): string {
  const unit = unitFor(name);
  return unit ? `${name} (${unit})` : name;
}

function num(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "—";
  if (digits < 0) return formatDisplay(value, digits);
  return roundHalfUp(value, digits);
}

function pct(level: number): string {
  const value = level <= 1 ? level * 100 : level;
  return Number.isInteger(value) ? String(value) : formatDisplay(value, 1);
}

function pText(pValue: number, digits: number): string {
  if (digits < 0) return formatPValue(pValue, digits);
  const floor = 10 ** -digits;
  if (pValue < floor) return `less than ${roundHalfUp(floor, digits)}`;
  return roundHalfUp(pValue, digits);
}

/** EN/ES sentences. Reads only the typed result: labels, inputs, and computed values. */
export function interpretResult(result: ProcedureResult): string[] {
  const digits = result.digits ?? 4;
  const lines: string[] = [];
  const level = pct(result.level);
  const a = named(result.variable);
  const b = result.variable2 ? named(result.variable2) : "";
  const es = result.language === "es";

  if ("lower" in result && "upper" in result && result.lower != null && result.upper != null) {
    if (result.proc === "one-mean") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la media de ${a} está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident the mean ${a} is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    } else if (result.proc === "one-prop") {
      const what = result.success ? `the proportion of ${result.success}` : `the proportion for ${a}`;
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que ${result.success ? `la proporción de ${result.success}` : `la proporción de ${a}`} está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident ${what} is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    } else if (result.proc === "two-means") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia de medias, ${a} menos ${b}, está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident the difference in means, ${a} minus ${b}, is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    } else if (result.proc === "paired") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia media de ${a} está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident the mean difference for ${a} is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    } else if (result.proc === "two-prop") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia de proporciones, ${a} menos ${b}, está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident the difference in proportions, ${a} minus ${b}, is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    } else if (result.proc === "slope") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la pendiente de ${b} sobre ${a} está entre ${num(result.lower, digits)} y ${num(result.upper, digits)}.`
        : `We are ${level}% confident the slope of ${b} on ${a} is between ${num(result.lower, digits)} and ${num(result.upper, digits)}.`);
    }
  }

  if (result.proc === "correlation") {
    lines.push(es
      ? `La correlación muestral entre ${a} y ${b} es r = ${num(result.r, digits)}.`
      : `The sample correlation between ${a} and ${b} is r = ${num(result.r, digits)}.`);
  }

  if (!("pValue" in result) || result.pValue == null) return lines;
  const verdict = result.pValue < result.alpha ? "reject" : "fail";
  const head = es
    ? `Con α = ${result.alpha}, el valor P es ${pText(result.pValue, digits)}.`
    : `At α = ${result.alpha}, the P-value is ${pText(result.pValue, digits)}.`;
  const claim = claimFor(result, a, b);
  if (verdict === "reject") {
    lines.push(es
      ? `${head} Rechazamos H₀. La muestra aporta evidencia ${claim}`
      : `${head} We reject H₀. The sample gives evidence ${claim}`);
  } else {
    lines.push(es
      ? `${head} No rechazamos H₀. La muestra no aporta suficiente evidencia ${claim}`
      : `${head} We fail to reject H₀. The sample does not give enough evidence ${claim}`);
  }
  return lines;
}

function claimFor(result: ProcedureResult, a: string, b: string): string {
  const alt = "alternative" in result ? result.alternative ?? "two" : "two";
  const nullText = "nullValue" in result && result.nullValue != null ? ` ${result.nullValue}` : "";
  const es = result.language === "es";
  if (result.proc === "one-mean") {
    if (alt === "less") return es ? `de que la media de ${a} es menor que${nullText}.` : `that the mean ${a} is less than${nullText}.`;
    if (alt === "greater") return es ? `de que la media de ${a} es mayor que${nullText}.` : `that the mean ${a} is greater than${nullText}.`;
    return es ? `de que la media de ${a} es distinta de${nullText}.` : `that the mean ${a} differs from${nullText}.`;
  }
  if (result.proc === "one-prop") {
    if (alt === "less") return es ? `de que la proporción poblacional es menor que${nullText}.` : `that the population proportion is less than${nullText}.`;
    if (alt === "greater") return es ? `de que la proporción poblacional es mayor que${nullText}.` : `that the population proportion is greater than${nullText}.`;
    return es ? `de que la proporción poblacional es distinta de${nullText}.` : `that the population proportion differs from${nullText}.`;
  }
  if (result.proc === "two-means") {
    return es ? `de que la media de ${a} es distinta de la media de ${b}.` : `that the mean of ${a} differs from the mean of ${b}.`;
  }
  if (result.proc === "paired") {
    return es ? `de que la diferencia media de ${a} es distinta de${nullText || " 0"}.` : `that the mean difference for ${a} differs from${nullText || " 0"}.`;
  }
  if (result.proc === "two-prop") {
    return es ? `de que las dos proporciones poblacionales son distintas.` : `that the two population proportions differ.`;
  }
  if (result.proc === "gof") {
    return es ? `de que las proporciones de las categorías de ${a} son distintas de las proporciones hipotéticas.` : `that the category proportions for ${a} differ from the hypothesized proportions.`;
  }
  if (result.proc === "independence") {
    return es ? `de que ${a} y ${b || "la segunda variable"} están asociadas.` : `that ${a} and ${b || "the second variable"} are associated.`;
  }
  if (result.proc === "anova") {
    return es ? `de que al menos una media de grupo de ${a} es distinta.` : `that at least one group mean of ${a} differs.`;
  }
  if (result.proc === "slope" || result.proc === "correlation") {
    return es ? `de que la pendiente de ${b} sobre ${a} es distinta de 0.` : `that the slope of ${b} on ${a} differs from 0.`;
  }
  return es ? `en contra de la hipótesis nula.` : `against the null hypothesis.`;
}
