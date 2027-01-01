import { describe, expect, it } from "vitest";
import { dbinom, pbinom, pchisq, pf, pnorm, pt, qbinom, qchisq, qf, qnorm, qt } from "../../src/stats/distributions";
import refs from "../fixtures/correctness-reference.json";
import { expectAbs, expectRel } from "./helpers";

const p = refs.probability as Record<string, number>;

describe("probability grid vs R", () => {
  it("matches the committed R sweep, including tails, df under 1, and binomial bounds", () => {
    const normals: Array<[number, string]> = [
      [-8, "-8"], [-3, "-3"], [-1.96, "-1.96"], [-1, "-1"], [0, "0"], [1, "1"],
      [1.6448536269514722, "1.64485362695147"], [1.96, "1.96"], [3, "3"], [8, "8"],
    ];
    for (const [x, key] of normals) {
      expectAbs(pnorm(x), p[`pnorm_${key}`], 1e-12, `pnorm ${x}`);
      expectAbs(1 - pnorm(x), p[`pnorm_upper_${key}`], 1e-12, `upper ${x}`);
    }
    const quantiles: Array<[number, string]> = [
      [1e-12, "1e-12"], [0.001, "0.001"], [0.025, "0.025"], [0.05, "0.05"], [0.5, "0.5"],
      [0.95, "0.95"], [0.975, "0.975"], [0.999, "0.999"], [1 - 1e-12, "0.999999999999"],
    ];
    for (const [q, key] of quantiles) {
      expectRel(qnorm(q), p[`qnorm_${key}`], 1e-8, `qnorm ${q}`);
    }
    for (const df of [0.5, 1, 2, 10, 40]) {
      expectAbs(pt(1, df), p[`pt_1_${df}`], 1e-8, `pt ${df}`);
      expectRel(qt(0.975, df), p[`qt_975_${df}`], 1e-7, `qt ${df}`);
      expectAbs(pchisq(3, df), p[`pchisq_3_${df}`], 1e-8, `chisq ${df}`);
      expectRel(qchisq(0.95, df), p[`qchisq_95_${df}`], 1e-7, `qchisq ${df}`);
    }
    for (const [df1, df2] of [[0.5, 0.5], [1, 1], [2, 15], [5, 20]] as const) {
      expectAbs(pf(2, df1, df2), p[`pf_2_${df1}_${df2}`], 1e-8, `pf ${df1} ${df2}`);
      expectRel(qf(0.95, df1, df2), p[`qf_95_${df1}_${df2}`], 1e-6, `qf ${df1} ${df2}`);
    }
    expectAbs(pbinom(5, 10, 0.5), p["pbinom_5_10_0.5"], 1e-12, "P(X<=5)");
    expectAbs(pbinom(4, 10, 0.5), p["pbinom_lt_5_10_0.5"], 1e-12, "P(X<5)");
    expectAbs(dbinom(5, 10, 0.5), p["dbinom_5_10_0.5"], 1e-12, "P(X=5)");
    expectAbs(1 - pbinom(5, 10, 0.5), p["pbinom_gt_5_10_0.5"], 1e-12, "P(X>5)");
    expect(qbinom(0.9, 20, 0.4)).toBe(p["qbinom_90_20_0.4"]);
    expect(pbinom(0, 0, 0.5)).toBe(p["pbinom_0_n0_p05"]);
    expect(dbinom(0, 20, 0)).toBe(1);
    expect(dbinom(20, 20, 1)).toBe(1);
  });
});
