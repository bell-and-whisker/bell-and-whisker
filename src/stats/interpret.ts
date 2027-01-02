import type { Alternative } from "./inference";
import { formatDisplay, formatPValue, roundHalfUp } from "../format/number";

export type InterpretKind =
  | "one-prop"
  | "two-prop"
  | "one-mean"
  | "two-means"
  | "paired"
  | "gof"
  | "independence"
  | "anova"
  | "slope"
  | "correlation";

export interface InterpretInput {
  kind: InterpretKind;
  variable: string;
  variable2?: string;
  success?: string;
  level: number;
  alpha: number;
  pValue?: number;
  estimate?: number;
  lower?: number;
  upper?: number;
  nullValue?: number;
  alternative?: Alternative;
  r?: number;
  digits?: number;
  language?: "en" | "es";
}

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

function decision(pValue: number, alpha: number): "reject" | "fail" {
  return pValue < alpha ? "reject" : "fail";
}

function pText(pValue: number, digits: number): string {
  if (digits < 0) return formatPValue(pValue, digits);
  const floor = 10 ** -digits;
  if (pValue < floor) return `less than ${roundHalfUp(floor, digits)}`;
  return roundHalfUp(pValue, digits);
}

/** Plain-language sentences for one confidence interval and, when present, one test. */
export function interpret(input: InterpretInput): string[] {
  const digits = input.digits ?? 4;
  const lines: string[] = [];
  const level = pct(input.level);
  const a = named(input.variable);
  const b = input.variable2 ? named(input.variable2) : "";

  const es = input.language === "es";
  if (input.lower != null && input.upper != null && input.kind !== "gof" && input.kind !== "independence" && input.kind !== "anova" && input.kind !== "correlation") {
    if (input.kind === "one-mean") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la media de ${a} está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident the mean ${a} is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    } else if (input.kind === "one-prop") {
      const what = input.success ? `the proportion of ${input.success}` : `the proportion for ${a}`;
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que ${input.success ? `la proporción de ${input.success}` : `la proporción de ${a}`} está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident ${what} is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    } else if (input.kind === "two-means") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia de medias, ${a} menos ${b}, está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident the difference in means, ${a} minus ${b}, is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    } else if (input.kind === "paired") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia media de ${a} está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident the mean difference for ${a} is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    } else if (input.kind === "two-prop") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la diferencia de proporciones, ${a} menos ${b}, está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident the difference in proportions, ${a} minus ${b}, is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    } else if (input.kind === "slope") {
      lines.push(es
        ? `Tenemos un ${level}% de confianza de que la pendiente de ${b} sobre ${a} está entre ${num(input.lower, digits)} y ${num(input.upper, digits)}.`
        : `We are ${level}% confident the slope of ${b} on ${a} is between ${num(input.lower, digits)} and ${num(input.upper, digits)}.`);
    }
  }

  if (input.kind === "correlation" && input.r != null) {
    lines.push(es
      ? `La correlación muestral entre ${a} y ${b} es r = ${num(input.r, digits)}.`
      : `The sample correlation between ${a} and ${b} is r = ${num(input.r, digits)}.`);
  }

  if (input.pValue == null) return lines;
  const verdict = decision(input.pValue, input.alpha);
  const head = es
    ? `Con α = ${input.alpha}, el valor P es ${pText(input.pValue, digits)}.`
    : `At α = ${input.alpha}, the P-value is ${pText(input.pValue, digits)}.`;
  const claim = claimFor(input, a, b);
  if (verdict === "reject") {
    lines.push(es
      ? `${head} Rechazamos H₀. La muestra aporta evidencia ${claim.evidence}`
      : `${head} We reject H₀. The sample gives evidence ${claim.evidence}`);
  } else {
    lines.push(es
      ? `${head} No rechazamos H₀. La muestra no aporta suficiente evidencia ${claim.evidence}`
      : `${head} We fail to reject H₀. The sample does not give enough evidence ${claim.evidence}`);
  }
  return lines;
}

function claimFor(input: InterpretInput, a: string, b: string): { evidence: string } {
  const alt = input.alternative ?? "two";
  const nullText = input.nullValue == null ? "" : ` ${input.nullValue}`;
  const es = input.language === "es";
  if (input.kind === "one-mean") {
    if (alt === "less") return { evidence: es ? `de que la media de ${a} es menor que${nullText}.` : `that the mean ${a} is less than${nullText}.` };
    if (alt === "greater") return { evidence: es ? `de que la media de ${a} es mayor que${nullText}.` : `that the mean ${a} is greater than${nullText}.` };
    return { evidence: es ? `de que la media de ${a} es distinta de${nullText}.` : `that the mean ${a} differs from${nullText}.` };
  }
  if (input.kind === "one-prop") {
    if (alt === "less") return { evidence: es ? `de que la proporción poblacional es menor que${nullText}.` : `that the population proportion is less than${nullText}.` };
    if (alt === "greater") return { evidence: es ? `de que la proporción poblacional es mayor que${nullText}.` : `that the population proportion is greater than${nullText}.` };
    return { evidence: es ? `de que la proporción poblacional es distinta de${nullText}.` : `that the population proportion differs from${nullText}.` };
  }
  if (input.kind === "two-means") {
    return { evidence: es ? `de que la media de ${a} es distinta de la media de ${b}.` : `that the mean of ${a} differs from the mean of ${b}.` };
  }
  if (input.kind === "paired") {
    return { evidence: es ? `de que la diferencia media de ${a} es distinta de${nullText || " 0"}.` : `that the mean difference for ${a} differs from${nullText || " 0"}.` };
  }
  if (input.kind === "two-prop") {
    return { evidence: es ? `de que las dos proporciones poblacionales son distintas.` : `that the two population proportions differ.` };
  }
  if (input.kind === "gof") {
    return { evidence: es ? `de que las proporciones de las categorías de ${a} son distintas de las proporciones hipotéticas.` : `that the category proportions for ${a} differ from the hypothesized proportions.` };
  }
  if (input.kind === "independence") {
    return { evidence: es ? `de que ${a} y ${b || "la segunda variable"} están asociadas.` : `that ${a} and ${b || "the second variable"} are associated.` };
  }
  if (input.kind === "anova") {
    return { evidence: es ? `de que al menos una media de grupo de ${a} es distinta.` : `that at least one group mean of ${a} differs.` };
  }
  if (input.kind === "slope" || input.kind === "correlation") {
    return { evidence: es ? `de que la pendiente de ${b} sobre ${a} es distinta de 0.` : `that the slope of ${b} on ${a} differs from 0.` };
  }
  return { evidence: es ? `en contra de la hipótesis nula.` : `against the null hypothesis.` };
}
