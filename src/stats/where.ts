export type WhereOp = "eq" | "neq" | "lt" | "le" | "gt" | "ge";

export interface WhereCondition {
  column: string;
  op: WhereOp;
  value: string;
}

export interface WhereSpec {
  first: WhereCondition;
  join?: "and" | "or";
  second?: WhereCondition;
}

export function cellMatches(cell: string, op: string, value: string): boolean {
  const target = Number(value);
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
}

function conditionMatches(columns: string[], row: string[], condition: WhereCondition): boolean {
  const index = columns.indexOf(condition.column);
  if (index < 0) return false;
  return cellMatches(row[index] ?? "", condition.op, condition.value);
}

export function rowMatchesWhere(columns: string[], row: string[], where: WhereSpec): boolean {
  const first = conditionMatches(columns, row, where.first);
  if (!where.second || !where.join) return first;
  const second = conditionMatches(columns, row, where.second);
  return where.join === "or" ? first || second : first && second;
}

export function rowsMatching(columns: string[], rows: string[][], where: WhereSpec | null | undefined): string[][] {
  if (!where) return rows;
  return rows.filter((row) => rowMatchesWhere(columns, row, where));
}

export function encodeWhere(where: WhereSpec | null | undefined): string {
  if (!where) return "";
  const parts = [where.first.column, where.first.op, where.first.value];
  if (where.second && where.join) parts.push(where.join, where.second.column, where.second.op, where.second.value);
  return parts.join("\t");
}

export function decodeWhere(text: string | null | undefined): WhereSpec | null {
  if (!text) return null;
  const parts = text.split("\t");
  if (parts.length < 3 || !parts[0]) return null;
  const first = { column: parts[0], op: parts[1] as WhereOp, value: parts[2] ?? "" };
  if (parts.length >= 7 && (parts[3] === "and" || parts[3] === "or") && parts[4]) {
    return { first, join: parts[3], second: { column: parts[4], op: parts[5] as WhereOp, value: parts[6] ?? "" } };
  }
  return { first };
}

export function describeWhere(where: WhereSpec): string {
  const one = (condition: WhereCondition) => `${condition.column} ${condition.op} ${condition.value}`;
  if (where.second && where.join) return `${one(where.first)} ${where.join} ${one(where.second)}`;
  return one(where.first);
}
