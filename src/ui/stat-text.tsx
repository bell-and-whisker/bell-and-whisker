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

const MATH_MARKS: Record<string, { base: string; sub?: string; hat?: boolean; bar?: boolean; spoken: string }> = {
  p0: { base: "p", sub: "0", spoken: "p naught" },
  "p₀": { base: "p", sub: "0", spoken: "p naught" },
  mu0: { base: "μ", sub: "0", spoken: "mu naught" },
  "μ0": { base: "μ", sub: "0", spoken: "mu naught" },
  "μ₀": { base: "μ", sub: "0", spoken: "mu naught" },
  "p-hat": { base: "p", hat: true, spoken: "p-hat" },
  "p̂": { base: "p", hat: true, spoken: "p-hat" },
  "x-bar": { base: "x", bar: true, spoken: "x-bar" },
  "x̄": { base: "x", bar: true, spoken: "x-bar" },
};

export function MathMark({ mark }: { mark: keyof typeof MATH_MARKS | string }) {
  const spec = MATH_MARKS[mark];
  if (!spec) return <>{mark}</>;
  return (
    <span className="stat-math">
      <span aria-hidden="true">
        <i>{spec.base}</i>
        {spec.hat ? <span className="math-hat">^</span> : null}
        {spec.bar ? <span className="math-bar">¯</span> : null}
        {spec.sub ? <sub>{spec.sub}</sub> : null}
      </span>
      <span className="vh">{spec.spoken}</span>
    </span>
  );
}

export function headerLabel(column: string): string | undefined {
  const spoken = spokenMath(column);
  return spoken === column ? undefined : spoken;
}
