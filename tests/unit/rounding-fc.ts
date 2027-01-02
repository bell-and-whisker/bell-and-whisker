/**
 * Property-check helpers for rounding.property.test.ts.
 *
 * Existing CI runs `tsc --noEmit` and `vitest` after `npm ci`, and root
 * package.json cannot gain a fast-check dependency in this change. Prefer the
 * real fast-check package when it is installed (e2e-harness workflow:
 * `npm install --no-save fast-check@^4`); otherwise use this local runner so
 * the property tests still execute.
 */
import { createRequire } from "node:module";

export type IntegerConstraints = { min: number; max: number };
export type DoubleConstraints = {
  min: number;
  max: number;
  noNaN?: boolean;
  noDefaultInfinity?: boolean;
};

export type Arbitrary<T> = { generate: (rng: () => number) => T };

export type FastCheckApi = {
  integer: (constraints: IntegerConstraints) => Arbitrary<number>;
  double: (constraints: DoubleConstraints) => Arbitrary<number>;
  property: {
    <A>(a: Arbitrary<A>, pred: (a: A) => void): unknown;
    <A, B>(a: Arbitrary<A>, b: Arbitrary<B>, pred: (a: A, b: B) => void): unknown;
    <A, B, C>(
      a: Arbitrary<A>,
      b: Arbitrary<B>,
      c: Arbitrary<C>,
      pred: (a: A, b: B, c: C) => void,
    ): unknown;
  };
  assert: (property: unknown, params?: { numRuns?: number }) => void;
};

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function localInteger(constraints: IntegerConstraints): Arbitrary<number> {
  const min = Math.ceil(constraints.min);
  const max = Math.floor(constraints.max);
  return {
    generate: (rng) => min + Math.floor(rng() * (max - min + 1)),
  };
}

function localDouble(constraints: DoubleConstraints): Arbitrary<number> {
  const { min, max } = constraints;
  return {
    generate: (rng) => {
      // Mix uniform samples with values near the endpoints so ties and signs appear.
      const pick = rng();
      if (pick < 0.05) return min;
      if (pick < 0.1) return max;
      if (pick < 0.15) return 0;
      return min + rng() * (max - min);
    },
  };
}

function localProperty(...args: unknown[]): unknown {
  return { __localProperty: true, args };
}

const typedLocalProperty = localProperty as FastCheckApi["property"];

function localAssert(property: unknown, params?: { numRuns?: number }): void {
  const wrapped = property as { args?: unknown[] };
  const args = wrapped.args ?? [];
  const predicate = args[args.length - 1] as (...values: unknown[]) => void;
  const arbitraries = args.slice(0, -1) as Array<Arbitrary<unknown>>;
  const numRuns = params?.numRuns ?? 100;
  const rng = mulberry32(0x9e3779b9);
  for (let i = 0; i < numRuns; i++) {
    const values = arbitraries.map((arbitrary) => arbitrary.generate(rng));
    predicate(...values);
  }
}

const localApi: FastCheckApi = {
  integer: localInteger,
  double: localDouble,
  property: typedLocalProperty,
  assert: localAssert,
};

function loadFastCheck(): FastCheckApi {
  try {
    const require = createRequire(import.meta.url);
    return require("fast-check") as FastCheckApi;
  } catch {
    return localApi;
  }
}

const fc = loadFastCheck();

export const integer = fc.integer.bind(fc);
export const double = fc.double.bind(fc);
export const property = fc.property;
export const assert = fc.assert.bind(fc);
