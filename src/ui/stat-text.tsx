const SPOKEN: Array<[string, string]> = [
  ["H₀", "H-naught"],
  ["Hₐ", "H alternative"],
  ["p̂₁", "p-hat 1"],
  ["p̂₂", "p-hat 2"],
  ["p̂", "p-hat"],
  ["x̄₁", "x-bar 1"],
  ["x̄₂", "x-bar 2"],
  ["x̄", "x-bar"],
  ["d̄", "d-bar"],
  ["s_d", "s d"],
  ["μ₁", "mu 1"],
  ["μ₂", "mu 2"],
  ["μ_d", "mu d"],
  ["μd", "mu d"],
  ["μ", "mu"],
  ["p₁", "p 1"],
  ["p₂", "p 2"],
  ["χ²", "chi-square"],
  ["σ", "sigma"],
  ["α", "alpha"],
  ["≠", "not equal to"],
  ["≤", "less than or equal to"],
  ["≥", "greater than or equal to"],
  ["−", "minus"],
];

export function spokenMath(text: string): string {
  let spoken = text;
  for (const [symbol, words] of SPOKEN) spoken = spoken.split(symbol).join(` ${words} `);
  return spoken.replace(/\s+/g, " ").replace(/\s+([.,:;])/g, "$1").trim();
}

export function StatPhrase({ text }: { text: string }) {
  const spoken = spokenMath(text);
  if (spoken === text) return <p className="stat-math">{text}</p>;
  return (
    <p className="stat-math">
      <span aria-hidden="true">{text}</span>
      <span className="vh">{spoken}</span>
    </p>
  );
}

export function headerLabel(column: string): string | undefined {
  const spoken = spokenMath(column);
  return spoken === column ? undefined : spoken;
}
