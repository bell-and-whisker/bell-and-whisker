import type { ReactNode } from "react";
import { englishFallback, spanishActive, t } from "./runtime";

/** Translate a UI string. If Spanish is on and the string is still English, mark it lang="en". */
export function Phrase({ text }: { text: string }) {
  const out = t(text);
  if (englishFallback(text)) return <span lang="en">{out}</span>;
  return <>{out}</>;
}

/** Dataset names, column names, and cell values stay in their original language. */
export function Data({ children }: { children: string }) {
  if (spanishActive() && /[A-Za-z]/.test(children)) return <span lang="en">{children}</span>;
  return <>{children}</>;
}

export function uiLang(text: string): "en" | undefined {
  return englishFallback(text) ? "en" : undefined;
}

export function dataLang(text: string): "en" | undefined {
  return spanishActive() && /[A-Za-z]/.test(text) ? "en" : undefined;
}

export function MaybePhrase({ text }: { text: string }): ReactNode {
  return <Phrase text={text} />;
}
