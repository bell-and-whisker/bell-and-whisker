import { collectNumeric, meanAndVariance } from "./descriptive";
import { mulberry32, sampleIndices } from "./rng";

export class FormulaError extends Error {}

type Tok = { kind: "num"; value: number } | { kind: "id"; value: string } | { kind: "op"; value: string };

function tokenize(src: string): Tok[] {
  const tokens: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if ("+-*/^(),".includes(ch)) {
      tokens.push({ kind: "op", value: ch });
      i += 1;
      continue;
    }
    if (ch === "`") {
      const end = src.indexOf("`", i + 1);
      if (end < 0) throw new FormulaError("A column name in backticks is missing its closing backtick.");
      tokens.push({ kind: "id", value: src.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const m = src.slice(i).match(/^[0-9]*\.?[0-9]+([eE][+-]?[0-9]+)?/);
      if (!m) throw new FormulaError(`Could not read a number near “${src.slice(i, i + 8)}”.`);
      tokens.push({ kind: "num", value: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const m = src.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
      tokens.push({ kind: "id", value: m![0] });
      i += m![0].length;
      continue;
    }
    throw new FormulaError(`Unexpected character “${ch}”.`);
  }
  return tokens;
}

function comb(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return NaN;
  let r = 1;
  const kk = Math.min(k, n - k);
  for (let i = 1; i <= kk; i++) r = (r * (n - kk + i)) / i;
  return r;
}

function perm(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) return NaN;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}

export function evaluateFormula(
  formula: string,
  columns: string[],
  row: string[],
  zContext?: { mean: number; sd: number; column: string },
): number {
  const tokens = tokenize(formula);
  let pos = 0;
  const peek = () => tokens[pos];
  const eat = (value?: string) => {
    const t = tokens[pos];
    if (!t || (value && !(t.kind === "op" && t.value === value))) {
      throw new FormulaError("The formula is incomplete or has unmatched parentheses.");
    }
    pos += 1;
    return t;
  };

  const parseExpr = (): number => {
    let v = parseTerm();
    while (peek()?.kind === "op" && (peek()!.value === "+" || peek()!.value === "-")) {
      const op = eat().value;
      const r = parseTerm();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  const parseTerm = (): number => {
    let v = parsePower();
    while (peek()?.kind === "op" && (peek()!.value === "*" || peek()!.value === "/")) {
      const op = eat().value;
      const r = parsePower();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const parsePower = (): number => {
    const v = parseUnary();
    if (peek()?.kind === "op" && peek()!.value === "^") {
      eat("^");
      return v ** parsePower();
    }
    return v;
  };
  const parseUnary = (): number => {
    if (peek()?.kind === "op" && peek()!.value === "-") {
      eat("-");
      return -parseUnary();
    }
    if (peek()?.kind === "op" && peek()!.value === "+") {
      eat("+");
      return parseUnary();
    }
    return parsePrimary();
  };
  const parsePrimary = (): number => {
    const t = peek();
    if (!t) throw new FormulaError("The formula ended too soon.");
    if (t.kind === "num") {
      pos += 1;
      return t.value;
    }
    if (t.kind === "op" && t.value === "(") {
      eat("(");
      const v = parseExpr();
      eat(")");
      return v;
    }
    if (t.kind === "id") {
      pos += 1;
      if (peek()?.kind === "op" && peek()!.value === "(") {
        eat("(");
        const args: number[] = [];
        if (!(peek()?.kind === "op" && peek()!.value === ")")) {
          args.push(parseExpr());
          while (peek()?.kind === "op" && peek()!.value === ",") {
            eat(",");
            args.push(parseExpr());
          }
        }
        eat(")");
        return callFn(t.value, args);
      }
      const idx = columns.indexOf(t.value);
      if (idx < 0) throw new FormulaError(`Unknown name “${t.value}”. Use a column name or backticks.`);
      const n = Number(row[idx]);
      return Number.isFinite(n) ? n : NaN;
    }
    throw new FormulaError("The formula could not be read.");
  };
  const callFn = (name: string, args: number[]): number => {
    if (name === "comb" && args.length === 2) return comb(args[0], args[1]);
    if (name === "perm" && args.length === 2) return perm(args[0], args[1]);
    if (name === "sqrt" && args.length === 1) return Math.sqrt(args[0]);
    if (name === "abs" && args.length === 1) return Math.abs(args[0]);
    if (name === "log" && args.length === 1) return Math.log(args[0]);
    if (name === "zscore") {
      if (args.length === 3) return (args[0] - args[1]) / args[2];
      if (args.length === 1 && zContext) return (args[0] - zContext.mean) / zContext.sd;
      throw new FormulaError("zscore needs zscore(x, mean, sd), or zscore(column) for a numeric column.");
    }
    throw new FormulaError(`Unknown function “${name}”.`);
  };

  const value = parseExpr();
  if (pos !== tokens.length) throw new FormulaError("The formula has extra text after a complete expression.");
  return value;
}

export function computeColumn(
  formula: string,
  columns: string[],
  rows: string[][],
): string[] {
  const zMatch = formula.trim().match(/^zscore\((`[^`]+`|[A-Za-z_][A-Za-z0-9_]*)\)$/);
  let zContext: { mean: number; sd: number; column: string } | undefined;
  if (zMatch) {
    const name = zMatch[1].startsWith("`") ? zMatch[1].slice(1, -1) : zMatch[1];
    const idx = columns.indexOf(name);
    if (idx < 0) throw new FormulaError(`Unknown column “${name}”.`);
    const sample = collectNumeric(rows.map((r) => r[idx]));
    const mv = meanAndVariance(sample.values);
    zContext = { mean: mv.mean, sd: Math.sqrt(mv.variance), column: name };
  }
  return rows.map((row) => {
    const v = evaluateFormula(formula, columns, row, zContext);
    return Number.isFinite(v) ? String(v) : "";
  });
}

export function binColumn(cells: string[], start: number, width: number): string[] {
  if (!(width > 0)) throw new FormulaError("Bin width must be greater than 0.");
  return cells.map((c) => {
    const n = Number(c);
    if (!Number.isFinite(n) || c.trim() === "") return "";
    const k = Math.floor((n - start) / width);
    const lo = start + k * width;
    const hi = lo + width;
    return `${lo} to ${hi}`;
  });
}

export function sequenceColumn(start: number, step: number, count: number): string[] {
  return Array.from({ length: count }, (_, i) => String(start + i * step));
}

export function randomNormalColumn(n: number, mean: number, sd: number, seed: number): string[] {
  const rand = mulberry32(seed);
  const out: string[] = [];
  while (out.length < n) {
    const u = Math.max(rand(), 1e-12);
    const v = rand();
    const mag = Math.sqrt(-2 * Math.log(u));
    out.push(String(mean + sd * mag * Math.cos(2 * Math.PI * v)));
    if (out.length < n) out.push(String(mean + sd * mag * Math.sin(2 * Math.PI * v)));
  }
  return out.slice(0, n);
}

export function randomExponentialColumn(n: number, mean: number, seed: number): string[] {
  if (!(mean > 0)) throw new FormulaError("Mean must be greater than 0.");
  const rand = mulberry32(seed);
  return Array.from({ length: n }, () => String(-mean * Math.log(Math.max(rand(), 1e-12))));
}

export function sampleMeanColumn(samples: number, size: number, draw: () => number): string[] {
  if (!Number.isInteger(samples) || samples < 1 || samples > 10000) throw new FormulaError("Number of samples must be a whole number from 1 to 10000.");
  if (!Number.isInteger(size) || size < 1 || size > 10000) throw new FormulaError("Sample size must be a whole number from 1 to 10000.");
  const means: string[] = [];
  for (let sample = 0; sample < samples; sample++) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += draw();
    means.push(String(sum / size));
  }
  return means;
}

export function randomSampleRows(rows: string[][], k: number, seed: number): string[][] {
  return sampleIndices(rows.length, k, seed, false).map((i) => rows[i].slice());
}

export function sortRows(rows: string[][], col: number, ascending: boolean): string[][] {
  return rows.slice().sort((a, b) => {
    const av = a[col] ?? "";
    const bv = b[col] ?? "";
    const an = Number(av);
    const bn = Number(bv);
    let cmp: number;
    if (av.trim() !== "" && bv.trim() !== "" && Number.isFinite(an) && Number.isFinite(bn)) cmp = an - bn;
    else cmp = av.localeCompare(bv, undefined, { numeric: true });
    return ascending ? cmp : -cmp;
  });
}

export function recodeColumn(cells: string[], rules: string): string[] {
  const map = new Map<string, string>();
  for (const part of rules.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) throw new FormulaError("Write each recode as old=new, separated by semicolons.");
    map.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim());
  }
  if (map.size === 0) throw new FormulaError("Enter at least one recode rule, such as M=Male; F=Female.");
  return cells.map((cell) => map.get(cell.trim()) ?? cell);
}

export function stackColumns(columns: string[], rows: string[][], selected: string[]): { columns: string[]; rows: string[][] } {
  if (selected.length < 2) throw new FormulaError("Choose at least two columns to stack.");
  const indexes = selected.map((name) => {
    const i = columns.indexOf(name);
    if (i < 0) throw new FormulaError(`No column is named ${name}.`);
    return i;
  });
  const keep = columns.map((_, i) => i).filter((i) => !indexes.includes(i));
  const nextCols = [...keep.map((i) => columns[i]), "Stacked group", "Stacked value"];
  const nextRows: string[][] = [];
  for (const row of rows) {
    for (const i of indexes) {
      nextRows.push([...keep.map((k) => row[k] ?? ""), columns[i], row[i] ?? ""]);
    }
  }
  return { columns: nextCols, rows: nextRows };
}

export function unstackColumns(_columns: string[], rows: string[][], groupCol: number, valueCol: number): { columns: string[]; rows: string[][] } {
  if (groupCol === valueCol) throw new FormulaError("Choose different columns for the group and the values.");
  const groups: string[] = [];
  const buckets = new Map<string, string[]>();
  for (const row of rows) {
    const g = (row[groupCol] ?? "").trim();
    if (!g) continue;
    if (!buckets.has(g)) {
      buckets.set(g, []);
      groups.push(g);
    }
    buckets.get(g)?.push(row[valueCol] ?? "");
  }
  if (groups.length < 2) throw new FormulaError("Unstack needs at least two groups.");
  const height = Math.max(...groups.map((g) => buckets.get(g)?.length ?? 0));
  const nextRows = Array.from({ length: height }, (_, r) => groups.map((g) => buckets.get(g)?.[r] ?? ""));
  return { columns: groups, rows: nextRows };
}

export function filterRows(rows: string[][], col: number, op: string, value: string): string[][] {
  const target = Number(value);
  return rows.filter((r) => {
    const cell = r[col] ?? "";
    const n = Number(cell);
    const numeric = cell.trim() !== "" && Number.isFinite(n) && Number.isFinite(target);
    if (op === "eq") return cell.trim() === value.trim();
    if (op === "neq") return cell.trim() !== value.trim();
    if (!numeric) return false;
    if (op === "lt") return n < target;
    if (op === "le") return n <= target;
    if (op === "gt") return n > target;
    if (op === "ge") return n >= target;
    return false;
  });
}
