# Statistical methods

Internal calculations keep full IEEE-754 precision. Display rounding happens only at the output layer.

## Locked defaults

- Sample variance and SD use the \(n-1\) denominator.
- Quartiles and percentiles use the textbook locator method: \(L = (k/100)n\). If \(L\) is an integer, average the \(L\)-th and \((L+1)\)-th ordered values; otherwise use the \(\lceil L \rceil\)-th value. On `1..13` this gives Q1 = 4, median = 7, Q3 = 10. On `1..17` it gives 5, 9, and 13. This is not R's default type-7 quantile.
- Two-sample t procedures use Welch's unpooled statistic and Satterthwaite degrees of freedom by default. A pooled option is available in the engine.
- Paired t drops incomplete pairs and reports the pair count and the dropped-row count. Difference = sample 1 − sample 2.
- One-proportion tests use \(p_0\) in the standard error. One-proportion intervals use the Wald interval with \(\hat p\).
- Two-proportion tests use the pooled standard error. Two-proportion intervals use the unpooled standard error.
- Chi-square tests use no continuity correction. Expected counts or proportions for goodness-of-fit are rescaled to the observed total.
- Missing cells (blank, `NA`, or non-numeric text in a numeric procedure) are ignored and counted. They are never treated as zero.
- P-values display to 4 decimal places, or as `< 0.0001` when smaller than 0.0001. StatCrunch drops trailing zeros in some P-values (`0.013` rather than `0.0130`) and writes `<0.0001` without a space. The numeric value is the same.
- One Mean and Two Means can use a z procedure when the population SD is known. The default remains the t procedure.
- Proportion confidence intervals use the Wald method, which is StatCrunch Standard-Wald. Agresti–Coull is not the default.
- Regression output includes the slope t test and, when n is at least 3, a 95% slope interval, a 95% interval for the mean response at the mean of X, and a 95% prediction interval at the mean of X.
- A procedure that cannot be computed, including n under 2 for a t procedure, zero variance, p0 of 0 or 1, one ANOVA group, or a one-column chi-square table, returns a text error. The display layer never shows NaN or Infinity.

## Numerical notes

- Mean and variance use a shifted two-pass algorithm so large nearly constant columns do not lose the SD to cancellation.
- Distribution CDFs use regularized incomplete beta and gamma from the bundled MIT `@stdlib` packages, plus `erfc` for the normal CDF.
- Inverse CDFs use bisection on those CDFs. Normal quantiles start from Acklam's approximation and one Halley step.
- NIST NumAcc4 values such as `10000000.1` are not exact in IEEE-754. The sample SD of the parsed doubles differs from the certified `0.1` by about \(5.6 \times 10^{-9}\) relative, which is still more than 6 significant digits. Other NIST univariate SDs meet \(10^{-9}\).
- NIST Pontius certified coefficients are for a quadratic model. The engine's simple linear fit of Pontius is checked against R `lm()`, not against the quadratic certificate.
- NIST NoInt1 is regression through the origin. The course engine fits a line with an intercept; NoInt1 is stored as an R reference for the no-intercept slope and is not treated as a with-intercept certificate.

## Histogram bins

Default bins are left-inclusive and right-exclusive, except the last bin, which includes the maximum. If the caller does not supply a start and width, the engine uses the Freedman–Diaconis width when the IQR is positive, otherwise the Sturges width.
