#!/usr/bin/env Rscript
# Generate full-precision R golden reference fixtures for Bell and Whisker.
# Covers every statistical procedure and probability calculator mode using
# the app's bundled datasets (public/datasets/*.csv) and standard summary inputs.
#
# Usage (from repo root):
#   Rscript tests/r/generate-goldens.R
# Optional flags:
#   --data-dir <path>   Override path to public/datasets (default: <repo>/public/datasets)
#   --out-dir  <path>   Override output directory (default: <repo>/goldens)

user_lib <- path.expand("~/R/library")
if (dir.exists(user_lib)) {
  .libPaths(c(user_lib, .libPaths()))
}
if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Package 'jsonlite' is required. Install with: install.packages('jsonlite')")
}

# ---- Resolve paths ----
raw_args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", raw_args, value = TRUE)
script_dir <- if (length(file_arg)) dirname(sub("^--file=", "", file_arg)) else "tests/r"
repo_root <- normalizePath(file.path(script_dir, "..", ".."), mustWork = FALSE)

trailing <- commandArgs(trailingOnly = TRUE)
get_flag <- function(name, default) {
  idx <- which(trailing == name)
  if (length(idx) && idx[1] < length(trailing)) trailing[idx[1] + 1] else default
}

data_dir <- normalizePath(get_flag("--data-dir", file.path(repo_root, "public", "datasets")), mustWork = TRUE)
out_dir  <- get_flag("--out-dir", file.path(repo_root, "goldens"))
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

# ---- Textbook locator quartiles (Triola) ----
# L = (k/100) * n. If L is an integer, average the L-th and (L+1)-th ordered
# values; otherwise take the ceiling(L)-th ordered value. (NOT R default type 7.)
locator_quantile <- function(x, p) {
  x <- sort(x[is.finite(x)])
  n <- length(x)
  if (n == 0) return(NA_real_)
  if (n == 1) return(x[1])
  if (p <= 0) return(x[1])
  if (p >= 1) return(x[n])
  L <- p * n
  nearest <- round(L)
  if (abs(L - nearest) < 1e-10) {
    k <- as.integer(nearest)
    if (k <= 0) return(x[1])
    if (k >= n) return(x[n])
    return(mean(c(x[k], x[k + 1])))
  }
  x[ceiling(L)]
}

read_ds <- function(file) {
  read.csv(file.path(data_dir, file), stringsAsFactors = FALSE, check.names = FALSE)
}

num_vec <- function(x) {
  v <- suppressWarnings(as.numeric(x))
  v[is.finite(v)]
}

# ---- Helper functions for procedures ----
calc_summary <- function(x) {
  x <- num_vec(x)
  n <- length(x)
  q1 <- locator_quantile(x, 0.25)
  med <- locator_quantile(x, 0.50)
  q3 <- locator_quantile(x, 0.75)
  list(
    n = n,
    mean = mean(x),
    variance = var(x),
    sd = sd(x),
    se = sd(x) / sqrt(n),
    min = min(x),
    q1 = q1,
    median = med,
    q3 = q3,
    max = max(x),
    range = max(x) - min(x),
    iqr = q3 - q1,
    sum = sum(x)
  )
}

calc_one_prop <- function(x, n, p0 = 0.5, level = 0.95) {
  phat <- x / n
  se_null <- sqrt(p0 * (1 - p0) / n)
  z <- (phat - p0) / se_null
  se_wald <- sqrt(phat * (1 - phat) / n)
  zcrit <- qnorm(1 - (1 - level) / 2)
  list(
    x = x, n = n, p0 = p0, level = level,
    phat = phat,
    se_null = se_null,
    z = z,
    p_two = 2 * (1 - pnorm(abs(z))),
    p_less = pnorm(z),
    p_greater = 1 - pnorm(z),
    ci_se = se_wald,
    ci_lower = phat - zcrit * se_wald,
    ci_upper = phat + zcrit * se_wald
  )
}

calc_two_prop <- function(x1, n1, x2, n2, level = 0.95) {
  p1 <- x1 / n1
  p2 <- x2 / n2
  diff <- p1 - p2
  p_pool <- (x1 + x2) / (n1 + n2)
  se_pool <- sqrt(p_pool * (1 - p_pool) * (1 / n1 + 1 / n2))
  z <- diff / se_pool
  se_unpool <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
  zcrit <- qnorm(1 - (1 - level) / 2)
  list(
    x1 = x1, n1 = n1, x2 = x2, n2 = n2, level = level,
    p1 = p1, p2 = p2, diff = diff,
    p_pooled = p_pool,
    se_pooled = se_pool,
    z = z,
    p_two = 2 * (1 - pnorm(abs(z))),
    p_less = pnorm(z),
    p_greater = 1 - pnorm(z),
    ci_se = se_unpool,
    ci_lower = diff - zcrit * se_unpool,
    ci_upper = diff + zcrit * se_unpool
  )
}

calc_one_mean <- function(x, mu0 = 0, level = 0.95) {
  x <- num_vec(x)
  tt <- t.test(x, mu = mu0, conf.level = level)
  tt_less <- t.test(x, mu = mu0, alternative = "less", conf.level = level)
  tt_greater <- t.test(x, mu = mu0, alternative = "greater", conf.level = level)
  list(
    n = length(x),
    mu0 = mu0,
    level = level,
    mean = mean(x),
    sd = sd(x),
    se = sd(x) / sqrt(length(x)),
    t = unname(tt$statistic),
    df = unname(tt$parameter),
    p_two = tt$p.value,
    p_less = tt_less$p.value,
    p_greater = tt_greater$p.value,
    ci_lower = tt$conf.int[1],
    ci_upper = tt$conf.int[2]
  )
}

calc_two_means_raw <- function(x1, x2, pooled = FALSE, level = 0.95) {
  x1 <- num_vec(x1)
  x2 <- num_vec(x2)
  tt <- t.test(x1, x2, var.equal = pooled, conf.level = level)
  diff <- mean(x1) - mean(x2)
  se <- if (pooled) {
    sp2 <- ((length(x1) - 1) * var(x1) + (length(x2) - 1) * var(x2)) / (length(x1) + length(x2) - 2)
    sqrt(sp2 * (1 / length(x1) + 1 / length(x2)))
  } else {
    sqrt(var(x1) / length(x1) + var(x2) / length(x2))
  }
  list(
    pooled = pooled,
    n1 = length(x1), mean1 = mean(x1), sd1 = sd(x1),
    n2 = length(x2), mean2 = mean(x2), sd2 = sd(x2),
    diff = diff,
    se = se,
    t = unname(tt$statistic),
    df = unname(tt$parameter),
    p_two = tt$p.value,
    ci_lower = tt$conf.int[1],
    ci_upper = tt$conf.int[2]
  )
}

calc_two_means_summary <- function(n1, m1, s1, n2, m2, s2, pooled = FALSE, level = 0.95) {
  diff <- m1 - m2
  if (pooled) {
    df <- n1 + n2 - 2
    sp2 <- ((n1 - 1) * s1^2 + (n2 - 1) * s2^2) / df
    se <- sqrt(sp2 * (1 / n1 + 1 / n2))
  } else {
    v1 <- s1^2 / n1
    v2 <- s2^2 / n2
    se <- sqrt(v1 + v2)
    df <- (v1 + v2)^2 / (v1^2 / (n1 - 1) + v2^2 / (n2 - 1))
  }
  t_stat <- diff / se
  tcrit <- qt(1 - (1 - level) / 2, df)
  list(
    pooled = pooled,
    n1 = n1, mean1 = m1, sd1 = s1,
    n2 = n2, mean2 = m2, sd2 = s2,
    diff = diff,
    se = se,
    t = t_stat,
    df = df,
    p_two = 2 * (1 - pt(abs(t_stat), df)),
    ci_lower = diff - tcrit * se,
    ci_upper = diff + tcrit * se
  )
}

calc_paired_raw <- function(x1, x2, mu0 = 0, level = 0.95) {
  ok <- is.finite(suppressWarnings(as.numeric(x1))) & is.finite(suppressWarnings(as.numeric(x2)))
  d <- as.numeric(x1)[ok] - as.numeric(x2)[ok]
  res <- calc_one_mean(d, mu0 = mu0, level = level)
  res$mean_diff <- res$mean
  res$sd_diff <- res$sd
  res
}

calc_paired_summary <- function(n, mean_diff, sd_diff, mu0 = 0, level = 0.95) {
  se <- sd_diff / sqrt(n)
  df <- n - 1
  t_stat <- (mean_diff - mu0) / se
  tcrit <- qt(1 - (1 - level) / 2, df)
  list(
    n = n, mu0 = mu0, level = level,
    mean_diff = mean_diff, sd_diff = sd_diff, se = se,
    t = t_stat, df = df,
    p_two = 2 * (1 - pt(abs(t_stat), df)),
    ci_lower = mean_diff - tcrit * se,
    ci_upper = mean_diff + tcrit * se
  )
}

calc_gof <- function(observed, expected_probs = NULL) {
  if (is.null(expected_probs)) {
    expected_probs <- rep(1 / length(observed), length(observed))
  }
  gt <- suppressWarnings(chisq.test(x = observed, p = expected_probs, correct = FALSE))
  list(
    observed = as.numeric(observed),
    expected = as.numeric(gt$expected),
    chi_square = unname(gt$statistic),
    df = unname(gt$parameter),
    p_value = gt$p.value
  )
}

calc_independence <- function(mat) {
  # Explicitly no Yates continuity correction (correct = FALSE)
  ct <- suppressWarnings(chisq.test(mat, correct = FALSE))
  list(
    chi_square = unname(ct$statistic),
    df = unname(ct$parameter),
    p_value = ct$p.value,
    expected = unname(lapply(seq_len(nrow(ct$expected)), function(i) as.numeric(ct$expected[i, ])))
  )
}

calc_anova_tukey <- function(values, groups, level = 0.95) {
  g <- factor(groups, levels = unique(groups))
  fit <- aov(values ~ g)
  sm <- summary(fit)[[1]]
  tk <- TukeyHSD(fit, conf.level = level)[[1]]
  grp_stats <- lapply(levels(g), function(lv) {
    xv <- values[g == lv]
    list(group = lv, n = length(xv), mean = mean(xv), sd = sd(xv))
  })
  tukey_pairs <- lapply(seq_len(nrow(tk)), function(i) {
    list(
      pair = rownames(tk)[i],
      diff = unname(tk[i, "diff"]),
      lower = unname(tk[i, "lwr"]),
      upper = unname(tk[i, "upr"]),
      p_adj = unname(tk[i, "p adj"])
    )
  })
  list(
    f_statistic = unname(sm[1, "F value"]),
    df_between = unname(sm[1, "Df"]),
    df_within = unname(sm[2, "Df"]),
    ss_between = unname(sm[1, "Sum Sq"]),
    ss_within = unname(sm[2, "Sum Sq"]),
    ms_between = unname(sm[1, "Mean Sq"]),
    ms_within = unname(sm[2, "Mean Sq"]),
    p_value = unname(sm[1, "Pr(>F)"]),
    groups = grp_stats,
    tukey_hsd = tukey_pairs
  )
}

calc_regression <- function(x, y, predict_x = NULL) {
  ok <- is.finite(x) & is.finite(y)
  x <- x[ok]; y <- y[ok]
  fit <- lm(y ~ x)
  sm <- summary(fit)
  coefs <- sm$coefficients
  r <- cor(x, y)
  out <- list(
    n = length(x),
    r = r,
    r_squared = sm$r.squared,
    intercept = unname(coefs[1, "Estimate"]),
    intercept_se = unname(coefs[1, "Std. Error"]),
    intercept_t = unname(coefs[1, "t value"]),
    intercept_p = unname(coefs[1, "Pr(>|t|)"]),
    slope = unname(coefs[2, "Estimate"]),
    slope_se = unname(coefs[2, "Std. Error"]),
    slope_t = unname(coefs[2, "t value"]),
    slope_p = unname(coefs[2, "Pr(>|t|)"]),
    residual_se = sm$sigma,
    df = fit$df.residual
  )
  if (!is.null(predict_x)) {
    out$predict_x <- predict_x
    out$predict_y <- unname(predict(fit, newdata = data.frame(x = predict_x)))
  }
  out
}

# ---- Load app datasets ----
ds_bmi    <- read_ds("bmi-of-men.csv")
ds_sleep  <- read_ds("weekday-sleep-hours.csv")
ds_waist  <- read_ds("waist-circumference-older-and-younger.csv")
ds_bp     <- read_ds("blood-pressure-first-and-third.csv")
ds_crash  <- read_ds("fatal-crashes-by-day.csv")
ds_hstat  <- read_ds("health-status-by-age-group.csv")
ds_hins   <- read_ds("health-insurance-by-age.csv")
ds_oats   <- read_ds("oat-yields-by-variety.csv")
ds_bike   <- read_ds("bike-share-temperature-and-rentals.csv")
ds_hs     <- read_ds("health-spending-and-life-expectancy.csv")
ds_union  <- read_ds("lab-union-membership-sample-of-400.csv")

# ---- Build full golden structure ----
# 1. Summary measures (textbook locator quartiles)
summary_measures <- list(
  bmi_of_men_var1 = calc_summary(ds_bmi$var1),
  weekday_sleep_hours_Sleep = calc_summary(ds_sleep$Sleep),
  waist_Older = calc_summary(ds_waist$Older),
  waist_Younger = calc_summary(ds_waist$Younger),
  blood_pressure_First = calc_summary(ds_bp$First),
  blood_pressure_Third = calc_summary(ds_bp$Third),
  bike_share_Temp = calc_summary(ds_bike$Temp),
  bike_share_BikesRented = calc_summary(ds_bike$BikesRented),
  locator_edge_1_13 = calc_summary(1:13),
  locator_edge_1_16 = calc_summary(1:16),
  locator_edge_1_17 = calc_summary(1:17),
  locator_edge_1_20 = calc_summary(1:20)
)

# 2. One proportion
union_yes <- sum(trimws(ds_union$Union) == "Yes")
union_n   <- sum(nzchar(trimws(ds_union$Union)))
one_proportion <- list(
  summary_60_100_p0_05 = calc_one_prop(60, 100, p0 = 0.5),
  summary_35_50_p0_05  = calc_one_prop(35, 50, p0 = 0.5),
  lab_union_400_yes_vs_05 = calc_one_prop(union_yes, union_n, p0 = 0.5)
)

# 3. Two proportions
two_proportions <- list(
  summary_40_100_vs_30_100 = calc_two_prop(40, 100, 30, 100),
  health_insurance_under19_vs_19to64 = calc_two_prop(
    ds_hins$Uninsured[1], ds_hins$Uninsured[1] + ds_hins$Insured[1],
    ds_hins$Uninsured[2], ds_hins$Uninsured[2] + ds_hins$Insured[2]
  )
)

# 4. One mean
one_mean <- list(
  weekday_sleep_mu8 = calc_one_mean(ds_sleep$Sleep, mu0 = 8),
  weekday_sleep_mu0 = calc_one_mean(ds_sleep$Sleep, mu0 = 0),
  bmi_of_men_mu25   = calc_one_mean(ds_bmi$var1, mu0 = 25)
)

# 5. Two means (Welch and pooled)
two_means <- list(
  waist_welch   = calc_two_means_raw(ds_waist$Older, ds_waist$Younger, pooled = FALSE),
  waist_pooled  = calc_two_means_raw(ds_waist$Older, ds_waist$Younger, pooled = TRUE),
  summary_welch = calc_two_means_summary(15, 7.9, 1.8, 15, 8.4, 1.5, pooled = FALSE),
  summary_pooled = calc_two_means_summary(15, 7.9, 1.8, 15, 8.4, 1.5, pooled = TRUE)
)

# 6. Paired differences
paired <- list(
  blood_pressure_first_minus_third = calc_paired_raw(ds_bp$First, ds_bp$Third, mu0 = 0),
  summary_n12_d1_2_s0_8 = calc_paired_summary(12, 1.2, 0.8, mu0 = 0)
)

# 7. Chi-square goodness of fit
chi_square_gof <- list(
  fatal_crashes_by_day_equal = calc_gof(ds_crash$Crashes),
  summary_10_20_30_equal = calc_gof(c(10, 20, 30))
)

# 8. Chi-square independence (no Yates)
hstat_mat <- as.matrix(ds_hstat[, -1])
hins_mat  <- as.matrix(ds_hins[, -1])
chi_square_independence <- list(
  health_status_by_age_group = calc_independence(hstat_mat),
  health_insurance_by_age = calc_independence(hins_mat),
  summary_2x2_10_20_30_40 = calc_independence(matrix(c(10, 20, 30, 40), nrow = 2, byrow = TRUE))
)

# 9. One-way ANOVA + Tukey HSD (oat-yields-by-variety stacked)
oats_vals <- c(num_vec(ds_oats$Reins), num_vec(ds_oats$Sumo), num_vec(ds_oats$Natty))
oats_grps <- c(
  rep("Reins", length(num_vec(ds_oats$Reins))),
  rep("Sumo",  length(num_vec(ds_oats$Sumo))),
  rep("Natty", length(num_vec(ds_oats$Natty)))
)
one_way_anova <- list(
  oat_yields_by_variety = calc_anova_tukey(oats_vals, oats_grps)
)

# 10. Correlation and regression
correlation_regression <- list(
  bike_share_temp_vs_rentals = calc_regression(num_vec(ds_bike$Temp), num_vec(ds_bike$BikesRented), predict_x = 70),
  health_spending_vs_life_exp = calc_regression(num_vec(ds_hs$Spending), num_vec(ds_hs$LifeExp), predict_x = 5)
)

# 11. Probability calculators (including Between P(a<=X<=b) and Outside P(X<a or X>b))
disc_vals <- c(0, 1, 2)
disc_probs <- c(0.2, 0.5, 0.3)
disc_mean <- sum(disc_vals * disc_probs)
disc_sd   <- sqrt(sum((disc_vals - disc_mean)^2 * disc_probs))

disc5_vals <- c(1, 2, 3, 4, 5)
disc5_probs <- c(0.1, 0.2, 0.35, 0.25, 0.1)
disc5_mean <- sum(disc5_vals * disc5_probs)
disc5_sd   <- sqrt(sum((disc5_vals - disc5_mean)^2 * disc5_probs))

calculators <- list(
  normal = list(
    std_left_1 = pnorm(1, 0, 1),
    std_left_1_96 = pnorm(1.96, 0, 1),
    std_right_1_96 = 1 - pnorm(1.96, 0, 1),
    std_between_neg1_1 = pnorm(1, 0, 1) - pnorm(-1, 0, 1),
    std_outside_neg1_96_1_96 = 1 - (pnorm(1.96, 0, 1) - pnorm(-1.96, 0, 1)),
    std_inv_left_0_975 = qnorm(0.975, 0, 1),
    std_inv_between_0_95_low = qnorm(0.025, 0, 1),
    std_inv_between_0_95_high = qnorm(0.975, 0, 1),
    m65_sd4_left_70 = pnorm(70, 65, 4),
    m65_sd4_between_61_69 = pnorm(69, 65, 4) - pnorm(61, 65, 4),
    m65_sd4_outside_61_69 = 1 - (pnorm(69, 65, 4) - pnorm(61, 65, 4))
  ),
  t = list(
    df10_left_1 = pt(1, 10),
    df10_left_1_812 = pt(1.812, 10),
    df10_right_2_228 = 1 - pt(2.228, 10),
    df10_between_neg2_228_2_228 = pt(2.228, 10) - pt(-2.228, 10),
    df10_outside_neg2_228_2_228 = 1 - (pt(2.228, 10) - pt(-2.228, 10)),
    df10_inv_left_0_975 = qt(0.975, 10),
    df10_inv_between_0_95_low = qt(0.025, 10),
    df10_inv_between_0_95_high = qt(0.975, 10),
    df13_right_2_4591561 = 1 - pt(2.4591561, 13)
  ),
  chi_square = list(
    df6_left_12_592 = pchisq(12.592, 6),
    df6_right_12_592 = 1 - pchisq(12.592, 6),
    df6_between_2_12 = pchisq(12, 6) - pchisq(2, 6),
    df6_outside_2_12 = 1 - (pchisq(12, 6) - pchisq(2, 6)),
    df6_inv_right_0_05 = qchisq(0.95, 6),
    df10_left_1 = pchisq(1, 10),
    df2_right_6_9512 = 1 - pchisq(6.9512, 2)
  ),
  f = list(
    df2_15_left_3_682 = pf(3.682, 2, 15),
    df2_15_right_3_682 = 1 - pf(3.682, 2, 15),
    df2_15_between_0_5_3_682 = pf(3.682, 2, 15) - pf(0.5, 2, 15),
    df2_15_outside_0_5_3_682 = 1 - (pf(3.682, 2, 15) - pf(0.5, 2, 15)),
    df2_15_inv_right_0_05 = qf(0.95, 2, 15),
    df10_20_left_1 = pf(1, 10, 20)
  ),
  binomial = list(
    n20_p03_mean = 20 * 0.3,
    n20_p03_sd = sqrt(20 * 0.3 * 0.7),
    n20_p03_eq_5 = dbinom(5, 20, 0.3),
    n20_p03_le_5 = pbinom(5, 20, 0.3),
    n20_p03_lt_5 = pbinom(4, 20, 0.3),
    n20_p03_ge_5 = 1 - pbinom(4, 20, 0.3),
    n20_p03_gt_5 = 1 - pbinom(5, 20, 0.3),
    n20_p03_between_3_8 = pbinom(8, 20, 0.3) - pbinom(2, 20, 0.3),
    n20_p03_outside_3_8 = 1 - (pbinom(8, 20, 0.3) - pbinom(2, 20, 0.3)),
    n20_p03_eq_0 = dbinom(0, 20, 0.3),
    n20_p03_eq_20 = dbinom(20, 20, 0.3),
    n10_p05_le_5 = pbinom(5, 10, 0.5),
    n10_p05_between_3_7 = pbinom(7, 10, 0.5) - pbinom(2, 10, 0.5),
    n10_p05_outside_3_7 = 1 - (pbinom(7, 10, 0.5) - pbinom(2, 10, 0.5)),
    n1000_p05_eq_500 = dbinom(500, 1000, 0.5),
    n1000_p05_ge_550 = 1 - pbinom(549, 1000, 0.5)
  ),
  custom_discrete = list(
    default_0_1_2 = list(
      values = disc_vals,
      probs = disc_probs,
      mean = disc_mean,
      sd = disc_sd,
      eq_1 = sum(disc_probs[disc_vals == 1]),
      le_1 = sum(disc_probs[disc_vals <= 1]),
      lt_1 = sum(disc_probs[disc_vals < 1]),
      ge_1 = sum(disc_probs[disc_vals >= 1]),
      gt_1 = sum(disc_probs[disc_vals > 1]),
      between_0_1 = sum(disc_probs[disc_vals >= 0 & disc_vals <= 1]),
      outside_0_1 = sum(disc_probs[disc_vals < 0 | disc_vals > 1])
    ),
    five_point_1_to_5 = list(
      values = disc5_vals,
      probs = disc5_probs,
      mean = disc5_mean,
      sd = disc5_sd,
      between_2_4 = sum(disc5_probs[disc5_vals >= 2 & disc5_vals <= 4]),
      outside_2_4 = sum(disc5_probs[disc5_vals < 2 | disc5_vals > 4])
    )
  )
)

goldens <- list(
  meta = list(
    r_version = R.version.string,
    quartile_method = "Triola textbook locator (L = (k/100)*n; average L and L+1 if integer, else ceiling(L))",
    yates_correction = FALSE,
    digits = 17
  ),
  summary_measures = summary_measures,
  one_proportion = one_proportion,
  two_proportions = two_proportions,
  one_mean = one_mean,
  two_means = two_means,
  paired = paired,
  chi_square_gof = chi_square_gof,
  chi_square_independence = chi_square_independence,
  one_way_anova = one_way_anova,
  correlation_regression = correlation_regression,
  calculators = calculators
)

out_path <- file.path(out_dir, "goldens.json")
jsonlite::write_json(goldens, out_path, auto_unbox = TRUE, pretty = TRUE, digits = 17, na = "null")
cat("Wrote", out_path, "\n")
