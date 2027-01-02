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
    expect(translate("Theme: Office")).toBe("Tema: Office");
    expect(translate("Renamed column to Hours")).toBe("Se cambió el nombre de la columna a Hours");
    expect(translate("Added 2 rows")).toBe("Se agregaron 2 filas");
    expect(translate("Removed 1 columns")).toBe("Se quitaron 1 columnas");
    expect(translate("Double-click a column header, or focus it and press Enter or F2, to rename it.")).toContain("F2");
  });
});
