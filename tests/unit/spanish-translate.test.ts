import { describe, expect, it } from "vitest";
import { translate } from "../../src/i18n/es";
import { nullMatchWarning } from "../../src/stats/null-match";

describe("Spanish translation", () => {
  it("translates dialog labels, conditions, the null warning, and chart text", () => {
    expect(translate("Null value")).toBe("Valor nulo");
    expect(translate("With summary")).toBe("Con resumen");
    expect(translate("Conditions")).toBe("Condiciones");
    expect(translate("Sample: n = 15, which is under 30. Check a normal probability plot and look for outliers before relying on the t or z result. The result is still shown.")).toContain("menor que 30");
    const warning = nullMatchWarning("7.9", 7.9, "mean");
    expect(translate(warning)).toContain("mismo que la media");
    expect(translate(warning)).not.toMatch(/hypothesized value/);
    expect(translate("Histogram of Sleep")).toBe("Histograma de Sleep");
    expect(translate("Suggested alt text")).toBe("Texto alternativo sugerido");
    expect(translate("Results hidden, press R to reveal.")).toContain("Resultados ocultos");
  });
});
