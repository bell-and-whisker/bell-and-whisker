export interface FrequencyRow {
  value: string;
  frequency: number;
  relative: number;
  cumulative: number;
  cumulativeRelative: number;
}

export function frequencyTable(
  cells: Array<string | number | null | undefined>,
  order: "value" | "worksheet" = "value",
): { rows: FrequencyRow[]; n: number; missing: number } {
  const counts = new Map<string, number>();
  const seen: string[] = [];
  let missing = 0;
  for (const c of cells) {
    const raw = c === null || c === undefined ? "" : String(c).trim();
    if (raw === "") {
      missing += 1;
      continue;
    }
    if (!counts.has(raw)) {
      counts.set(raw, 0);
      seen.push(raw);
    }
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  const keys = order === "worksheet" ? seen : seen.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const n = keys.reduce((s, k) => s + (counts.get(k) ?? 0), 0);
  let cum = 0;
  const rows: FrequencyRow[] = keys.map((value) => {
    const frequency = counts.get(value) ?? 0;
    cum += frequency;
    return {
      value,
      frequency,
      relative: n === 0 ? 0 : frequency / n,
      cumulative: cum,
      cumulativeRelative: n === 0 ? 0 : cum / n,
    };
  });
  return { rows, n, missing };
}

export interface ContingencyTable {
  rowLabels: string[];
  colLabels: string[];
  counts: number[][];
  rowTotals: number[];
  colTotals: number[];
  total: number;
  missing: number;
  expected: number[][];
  chiSquareContrib: number[][];
}

export function contingencyTable(
  rowCells: Array<string | number | null | undefined>,
  colCells: Array<string | number | null | undefined>,
): ContingencyTable {
  const n = Math.min(rowCells.length, colCells.length);
  const rowIndex = new Map<string, number>();
  const colIndex = new Map<string, number>();
  const rowLabels: string[] = [];
  const colLabels: string[] = [];
  let missing = 0;
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const r = rowCells[i] === null || rowCells[i] === undefined ? "" : String(rowCells[i]).trim();
    const c = colCells[i] === null || colCells[i] === undefined ? "" : String(colCells[i]).trim();
    if (r === "" || c === "") {
      missing += 1;
      continue;
    }
    if (!rowIndex.has(r)) {
      rowIndex.set(r, rowLabels.length);
      rowLabels.push(r);
    }
    if (!colIndex.has(c)) {
      colIndex.set(c, colLabels.length);
      colLabels.push(c);
    }
    pairs.push([rowIndex.get(r)!, colIndex.get(c)!]);
  }
  rowLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  colLabels.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  // Rebuild indices after sort
  const rMap = new Map(rowLabels.map((v, i) => [v, i]));
  const cMap = new Map(colLabels.map((v, i) => [v, i]));
  const counts = rowLabels.map(() => colLabels.map(() => 0));
  // Re-walk original pairs via labels
  const origRow = [...rowIndex.keys()];
  const origCol = [...colIndex.keys()];
  for (const [ri, ci] of pairs) {
    counts[rMap.get(origRow[ri])!][cMap.get(origCol[ci])!] += 1;
  }
  const rowTotals = counts.map((row) => row.reduce((s, v) => s + v, 0));
  const colTotals = colLabels.map((_, j) => counts.reduce((s, row) => s + row[j], 0));
  const total = rowTotals.reduce((s, v) => s + v, 0);
  const expected = counts.map((row, i) =>
    row.map((_, j) => (total === 0 ? 0 : (rowTotals[i] * colTotals[j]) / total)),
  );
  const chiSquareContrib = counts.map((row, i) =>
    row.map((obs, j) => {
      const e = expected[i][j];
      return e === 0 ? 0 : ((obs - e) * (obs - e)) / e;
    }),
  );
  return { rowLabels, colLabels, counts, rowTotals, colTotals, total, missing, expected, chiSquareContrib };
}
