import { describe, it } from "vitest";
import {
  pbinom,
  pchisq,
  pf,
  pnorm,
  pt,
  qnorm,
  qt,
} from "../../src/stats/distributions";
import refs from "../fixtures/r-reference.json";
import { expectAbs, expectRel } from "./helpers";

describe("distribution functions vs R", () => {
  const d = refs.distributions;

  it("normal", () => {
    expectAbs(pnorm(1.96), d.pnorm_1_96, 1e-12, "pnorm");
    expectRel(qnorm(0.975), d.qnorm_975, 1e-10, "qnorm");
    expectAbs(pnorm(70, 65, 4), d.pnorm_70_65_4, 1e-10, "pnorm shifted");
    expectRel(qnorm(0.95), 1.6448536269514722, 1e-10, "qnorm 0.95");
  });

  it("t", () => {
    expectRel(qt(0.975, 10), d.pt_1_975_10, 1e-8, "qt");
    expectAbs(1 - pt(2.4591561, 13), d.pt_upper_2_4591561_13, 1e-8, "t upper");
  });

  it("chi-square and F", () => {
    expectAbs(1 - pchisq(14.0174, 6), d.pchisq_upper_14_0174_6, 1e-8, "chisq");
    expectAbs(1 - pf(6.9512195, 2, 15), d.pf_upper_6_9512195_2_15, 1e-8, "F");
    // Verified F calculator: P(F >= 6.9512 | 2, 15) = 0.00730601
    expectAbs(1 - pf(6.9512, 2, 15), 0.00730601, 5e-8, "verified F");
  });

  it("binomial", () => {
    expectAbs(pbinom(5, 10, 0.5), d.pbinom_5_10_0_5, 1e-10, "binom cdf");
    expectAbs(1 - pbinom(549, 1000, 0.5), d.pbinom_upper_550_1000_0_5, 1e-8, "binom upper");
    expectAbs(pbinom(10, 20, 0.62), d.pbinom_10_20_0_62, 1e-10, "binom 20");
  });
});
