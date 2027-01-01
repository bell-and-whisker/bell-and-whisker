import { describe, expect, it } from "vitest";
import { ES } from "../../src/i18n/es";
import { TRANSLATION_REVIEWED } from "../../src/i18n/language";

describe("Spanish strings", () => {
  it("uses the requested statistics terms and stays unreviewed", () => {
    expect(ES.Describe).toBe("Describir");
    expect(ES["One Mean"]).toBe("Una media");
    expect(ES["Show P-value curve"]).toContain("valor P");
    expect(TRANSLATION_REVIEWED).toBe(false);
  });
});
