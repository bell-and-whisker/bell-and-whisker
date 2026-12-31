export function relErr(actual: number, expected: number): number {
  if (!Number.isFinite(actual) || !Number.isFinite(expected)) return Infinity;
  const scale = Math.max(Math.abs(expected), 1e-30);
  return Math.abs(actual - expected) / scale;
}

export function expectRel(actual: number, expected: number, tol: number, label = ""): void {
  const err = relErr(actual, expected);
  if (!(err <= tol)) {
    throw new Error(`${label} relative error ${err} > ${tol}: actual=${actual} expected=${expected}`);
  }
}

export function expectAbs(actual: number, expected: number, tol: number, label = ""): void {
  const err = Math.abs(actual - expected);
  if (!(err <= tol)) {
    throw new Error(`${label} absolute error ${err} > ${tol}: actual=${actual} expected=${expected}`);
  }
}
