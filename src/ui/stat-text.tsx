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

const SUBSCRIPT_MARKS: Array<[RegExp, string, string]> = [
  [/μ_d|μd/g, "μ", "d"],
  [/s_d/g, "s", "d"],
  [/p0|p₀/g, "p", "0"],
  [/μ0|μ₀/g, "μ", "0"],
];

export function MathText({ text }: { text: string }) {
  const nodes: Array<string | { base: string; sub: string; key: string }> = [];
  let remaining = text;
  let index = 0;
  while (remaining.length > 0) {
    let earliest: { at: number; length: number; base: string; sub: string } | null = null;
    for (const [pattern, base, sub] of SUBSCRIPT_MARKS) {
      pattern.lastIndex = 0;
      const match = pattern.exec(remaining);
      if (match && (earliest === null || match.index < earliest.at)) {
        earliest = { at: match.index, length: match[0].length, base, sub };
      }
    }
    if (!earliest) {
      nodes.push(remaining);
      break;
    }
    if (earliest.at > 0) nodes.push(remaining.slice(0, earliest.at));
    nodes.push({ base: earliest.base, sub: earliest.sub, key: `${earliest.base}-${index}` });
    remaining = remaining.slice(earliest.at + earliest.length);
    index += 1;
  }
  return (
    <>
      {nodes.map((node, i) => typeof node === "string" ? node : (
        <span key={`${node.key}-${i}`}>
          <i>{node.base}</i>
          <sub>{node.sub}</sub>
        </span>
      ))}
    </>
  );
}

export function StatPhrase({ text }: { text: string }) {
  const spoken = spokenMath(text);
  return (
    <p className="stat-math">
      <span aria-hidden="true"><MathText text={text} /></span>
      <span className="vh">{spoken === text ? text : spoken}</span>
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
  "μ_d": { base: "μ", sub: "d", spoken: "mu d" },
  "μd": { base: "μ", sub: "d", spoken: "mu d" },
  "s_d": { base: "s", sub: "d", spoken: "s d" },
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
