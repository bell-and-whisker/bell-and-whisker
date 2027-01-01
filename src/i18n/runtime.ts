type SpanishModule = typeof import("./es");

let spanish: SpanishModule | null = null;

export function setSpanishModule(mod: SpanishModule | null) {
  spanish = mod;
}

export function spanishActive(): boolean {
  return spanish !== null;
}

export function t(text: string): string {
  if (!spanish) return text;
  return spanish.translate(text);
}

/** True when Spanish is on and this UI string is still English. */
export function englishFallback(text: string): boolean {
  return spanishActive() && t(text) === text && /[A-Za-z]/.test(text);
}
