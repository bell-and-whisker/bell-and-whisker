/** k < 5 check. Single categorical values are always checked. Pairwise combinations are included when includePairs is true. */
export function kAnonymityFlags(columns: string[], rows: string[][], categorical: boolean[], includePairs = true): string[] {
  const choiceIds = columns.filter((_, index) => categorical[index]);
  const flags: string[] = [];
  for (const id of choiceIds) {
    const index = columns.indexOf(id);
    const counts = new Map<string, number>();
    for (const row of rows) {
      const value = row[index] ?? "";
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    for (const [value, count] of counts) {
      if (value && count < 5) flags.push(`${id} = ${value} has ${count} response(s), fewer than 5.`);
    }
  }
  if (!includePairs) return flags;
  for (let i = 0; i < choiceIds.length; i++) {
    for (let j = i + 1; j < choiceIds.length; j++) {
      const left = columns.indexOf(choiceIds[i]);
      const right = columns.indexOf(choiceIds[j]);
      const counts = new Map<string, number>();
      for (const row of rows) {
        const key = `${row[left] ?? ""} | ${row[right] ?? ""}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      for (const [value, count] of counts) {
        if (count < 5) flags.push(`${choiceIds[i]} and ${choiceIds[j]}: “${value}” has ${count} response(s), fewer than 5.`);
      }
    }
  }
  return flags;
}

function replaceSmallValues(columns: string[], rows: string[][], categorical: boolean[], replacement: string): string[][] {
  const next = rows.map((row) => row.slice());
  columns.forEach((_, index) => {
    if (!categorical[index]) return;
    const counts = new Map<string, number>();
    for (const row of next) {
      const value = row[index] ?? "";
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    for (const row of next) {
      const value = row[index] ?? "";
      if (value && (counts.get(value) ?? 0) < 5) row[index] = replacement;
    }
  });
  return next;
}

/** Replace each categorical value that appears fewer than 5 times with Other. */
export function mergeSmallCategories(columns: string[], rows: string[][], categorical: boolean[]): string[][] {
  return replaceSmallValues(columns, rows, categorical, "Other");
}

/** Blank each categorical value that appears fewer than 5 times. */
export function suppressSmallCategories(columns: string[], rows: string[][], categorical: boolean[]): string[][] {
  return replaceSmallValues(columns, rows, categorical, "");
}
