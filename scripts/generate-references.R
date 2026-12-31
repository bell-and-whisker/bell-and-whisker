#!/usr/bin/env Rscript
# Generate JSON reference fixtures from R for Bell and Whisker.
# Locator quartiles match the STAT C1000 textbook method, not R type 7.

args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args, value = TRUE)
script_dir <- if (length(file_arg)) dirname(sub("^--file=", "", file_arg)) else "scripts"
root <- normalizePath(file.path(script_dir, ".."))
out_dir <- file.path(root, "tests", "fixtures")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)
nist_dir <- file.path(root, "reference", "nist")
data_dir <- file.path(root, "public", "datasets")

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

summary_vec <- function(x) {
  x <- x[is.finite(x)]
  n <- length(x)
  list(
    n = n,
    mean = mean(x),
    variance = var(x),
    sd = sd(x),
    se = sd(x) / sqrt(n),
    median = locator_quantile(x, 0.5),
    q1 = locator_quantile(x, 0.25),
    q3 = locator_quantile(x, 0.75),
    iqr = locator_quantile(x, 0.75) - locator_quantile(x, 0.25),
    min = min(x),
    max = max(x),
    range = max(x) - min(x),
    sum = sum(x),
    p80 = locator_quantile(x, 0.80)
  )
}

read_nist_univariate <- function(path) {
  lines <- readLines(path, warn = FALSE)
  start <- tail(grep("^Data:", lines), 1)
  vals <- suppressWarnings(as.numeric(trimws(lines[(start + 1):length(lines)])))
  vals[is.finite(vals)]
}

read_nist_lls <- function(path) {
  lines <- readLines(path, warn = FALSE)
  start <- tail(grep("^Data:", lines), 1)
  body <- lines[(start + 1):length(lines)]
  body <- body[nzchar(trimws(body))]
  nums <- lapply(strsplit(trimws(body), "[[:space:]]+"), as.numeric)
  mat <- do.call(rbind, nums)
  list(y = mat[, 1], x = mat[, 2])
}

read_nist_anova <- function(path) {
  lines <- readLines(path, warn = FALSE)
  start <- tail(grep("^Data:", lines), 1)
  body <- lines[(start + 1):length(lines)]
  body <- body[nzchar(trimws(body))]
  parts <- strsplit(trimws(body), "[[:space:]]+")
  g <- character()
  y <- numeric()
  for (p in parts) {
    if (length(p) < 2) next
    yy <- suppressWarnings(as.numeric(p[2]))
    if (!is.finite(yy)) next
    g <- c(g, p[1])
    y <- c(y, yy)
  }
  list(group = g, y = y)
}

# ---- Distributions ----
dist <- list(
  pnorm_1_96 = pnorm(1.96),
  qnorm_975 = qnorm(0.975),
  qnorm_95 = qnorm(0.95),
  pnorm_70_65_4 = pnorm(70, 65, 4),
  pt_1_975_10 = qt(0.975, 10),
  pt_upper_2_4591561_13 = 1 - pt(2.4591561, 13),
  pchisq_upper_6_9512_2 = 1 - pchisq(6.9512, 2),
  pchisq_upper_14_0174_6 = 1 - pchisq(14.0174, 6),
  pf_upper_6_9512195_2_15 = 1 - pf(6.9512195, 2, 15),
  dbinom_500_1000_0_5 = dbinom(500, 1000, 0.5),
  pbinom_5_10_0_5 = pbinom(5, 10, 0.5),
  pbinom_upper_550_1000_0_5 = 1 - pbinom(549, 1000, 0.5),
  pbinom_10_20_0_62 = pbinom(10, 20, 0.62),
  pbinom_between_10_15_20_0_62 = pbinom(15, 20, 0.62) - pbinom(9, 20, 0.62)
)

# ---- Locator quartiles ----
quartiles <- list(
  `1_13` = list(q1 = locator_quantile(1:13, 0.25), median = locator_quantile(1:13, 0.5), q3 = locator_quantile(1:13, 0.75)),
  `1_17` = list(q1 = locator_quantile(1:17, 0.25), median = locator_quantile(1:17, 0.5), q3 = locator_quantile(1:17, 0.75)),
  n4k = list(n = 8, q1 = locator_quantile(1:8, 0.25), median = locator_quantile(1:8, 0.5), q3 = locator_quantile(1:8, 0.75)),
  n4k1 = list(n = 9, q1 = locator_quantile(1:9, 0.25), median = locator_quantile(1:9, 0.5), q3 = locator_quantile(1:9, 0.75)),
  n4k2 = list(n = 10, q1 = locator_quantile(1:10, 0.25), median = locator_quantile(1:10, 0.5), q3 = locator_quantile(1:10, 0.75)),
  n4k3 = list(n = 11, q1 = locator_quantile(1:11, 0.25), median = locator_quantile(1:11, 0.5), q3 = locator_quantile(1:11, 0.75))
)

# ---- NIST univariate ----
nist_univ <- list()
for (nm in c("NumAcc1", "NumAcc2", "NumAcc3", "NumAcc4", "Michelso", "PiDigits")) {
  x <- read_nist_univariate(file.path(nist_dir, paste0(nm, ".dat")))
  nist_univ[[nm]] <- summary_vec(x)
}

# ---- NIST linear (Norris, NoInt1) and Pontius simple linear vs R ----
norris <- read_nist_lls(file.path(nist_dir, "Norris.dat"))
fit_n <- lm(y ~ x, data = norris)
s_n <- summary(fit_n)
noint <- read_nist_lls(file.path(nist_dir, "NoInt1.dat"))
fit_0 <- lm(y ~ x - 1, data = noint)
pontius <- read_nist_lls(file.path(nist_dir, "Pontius.dat"))
fit_p <- lm(y ~ x, data = pontius)

nist_reg <- list(
  Norris = list(
    intercept = unname(coef(fit_n)[1]),
    slope = unname(coef(fit_n)[2]),
    intercept_se = unname(s_n$coefficients[1, 2]),
    slope_se = unname(s_n$coefficients[2, 2]),
    residual_sd = s_n$sigma,
    r_squared = s_n$r.squared
  ),
  NoInt1 = list(
    slope = unname(coef(fit_0)[1]),
    residual_sd = summary(fit_0)$sigma,
    note = "NIST NoInt1 is regression through the origin; the course engine fits with intercept by default. Fixture stores the no-intercept slope for documentation; tests compare Norris certified values and a with-intercept R fit of NoInt1 separately."
  ),
  NoInt1_with_intercept = {
    fit <- lm(y ~ x, data = noint)
    s <- summary(fit)
    list(intercept = unname(coef(fit)[1]), slope = unname(coef(fit)[2]), residual_sd = s$sigma, r_squared = s$r.squared)
  },
  Pontius_simple_linear = {
    s <- summary(fit_p)
    list(intercept = unname(coef(fit_p)[1]), slope = unname(coef(fit_p)[2]), residual_sd = s$sigma, r_squared = s$r.squared,
         note = "NIST Pontius certified values are for a quadratic model. Simple linear coefficients here are from R lm().")
  }
)

# ---- NIST ANOVA ----
nist_anova <- list()
for (nm in c("SiRstv", "SmLs01", "AtmWtAg")) {
  d <- read_nist_anova(file.path(nist_dir, paste0(nm, ".dat")))
  fit <- aov(y ~ factor(group), data = d)
  tab <- summary(fit)[[1]]
  nist_anova[[nm]] <- list(
    df_between = tab[1, "Df"],
    df_within = tab[2, "Df"],
    ss_between = tab[1, "Sum Sq"],
    ss_within = tab[2, "Sum Sq"],
    ms_between = tab[1, "Mean Sq"],
    ms_within = tab[2, "Mean Sq"],
    f = tab[1, "F value"],
    p = tab[1, "Pr(>F)"],
    residual_sd = sqrt(tab[2, "Mean Sq"])
  )
}

# ---- Course verified examples ----
health <- read.csv(file.path(data_dir, "health-spending-and-life-expectancy.csv"), stringsAsFactors = FALSE)
fit_h <- lm(LifeExp ~ Spending, data = health)
s_h <- summary(fit_h)

chick <- read.csv(file.path(data_dir, "chick-weights-by-feed.csv"), stringsAsFactors = FALSE)
chick_long <- data.frame(
  weight = c(chick$Horsebean, chick$Linseed, chick$Soybean),
  feed = factor(rep(c("Horsebean", "Linseed", "Soybean"), each = nrow(chick)))
)
fit_c <- aov(weight ~ feed, data = chick_long)
tab_c <- summary(fit_c)[[1]]

paired <- read.csv(file.path(data_dir, "state-mmr-coverage-paired.csv"), stringsAsFactors = FALSE)
pt_paired <- t.test(paired$MMR_2023_24, paired$MMR_2014_15, paired = TRUE)

bp <- read.csv(file.path(data_dir, "blood-pressure-first-and-third.csv"), stringsAsFactors = FALSE)
pt_bp <- t.test(bp$First, bp$Third, paired = TRUE)

waist <- read.csv(file.path(data_dir, "waist-circumference-older-and-younger.csv"), stringsAsFactors = FALSE)
wt_welch <- t.test(waist$Older, waist$Younger, var.equal = FALSE)
wt_pool <- t.test(waist$Older, waist$Younger, var.equal = TRUE)

bmi <- read.csv(file.path(data_dir, "bmi-of-men.csv"), stringsAsFactors = FALSE)
# Course example uses a one-sample t; store the sample summary and a test vs 25.
bmi_sum <- summary_vec(bmi$var1)
bmi_t <- t.test(bmi$var1, mu = 25)

sleep <- read.csv(file.path(data_dir, "weekday-sleep-hours.csv"), stringsAsFactors = FALSE)
sleep_sum <- summary_vec(sleep$Sleep)
sleep_ci <- t.test(sleep$Sleep)

# Verified proportion examples from the course notes
prop1 <- prop.test(108, 150, p = 0.8, alternative = "less", correct = FALSE)
# Manual z to match locked defaults (prop.test uses a slightly different SE form)
phat <- 108 / 150
z1 <- (phat - 0.8) / sqrt(0.8 * 0.2 / 150)
p1 <- pnorm(z1)

p_a <- 108 / 150
p_b <- 131 / 160
p_pool <- (108 + 131) / (150 + 160)
z2 <- (p_a - p_b) / sqrt(p_pool * (1 - p_pool) * (1 / 150 + 1 / 160))
p2 <- 2 * (1 - pnorm(abs(z2)))

# Chi-square verified
gof_obs <- c(38, 41, 35, 44, 52, 71, 59)
gof <- chisq.test(gof_obs)
gof2_obs <- c(48, 39, 43, 46, 52, 57, 45, 30, 45, 41, 52, 50)
days <- c(30, 31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30)
gof2 <- chisq.test(gof2_obs, p = days / sum(days))

happy <- as.matrix(read.csv(file.path(data_dir, "happiness-by-age-group.csv"), row.names = 1))
chi_ind <- chisq.test(happy, correct = FALSE)

# Two-sample verified summary: difference 2.5, SE 1.3763515, df 34.943338, t 1.8163965
# Reconstruct from the published summary if the raw two-sample numbers are not in the notes.
# The notes give the output, so we store those published targets separately in verified.json.

course <- list(
  regression_health = list(
    intercept = unname(coef(fit_h)[1]),
    slope = unname(coef(fit_h)[2]),
    r = unname(cor(health$Spending, health$LifeExp)),
    r_squared = s_h$r.squared,
    residual_sd = s_h$sigma,
    intercept_se = unname(s_h$coefficients[1, 2]),
    slope_se = unname(s_h$coefficients[2, 2]),
    intercept_t = unname(s_h$coefficients[1, 3]),
    slope_t = unname(s_h$coefficients[2, 3]),
    intercept_p = unname(s_h$coefficients[1, 4]),
    slope_p = unname(s_h$coefficients[2, 4]),
    n = nrow(health)
  ),
  anova_chick = list(
    df_between = tab_c[1, "Df"],
    df_within = tab_c[2, "Df"],
    ss_between = tab_c[1, "Sum Sq"],
    ss_within = tab_c[2, "Sum Sq"],
    ms_between = tab_c[1, "Mean Sq"],
    ms_within = tab_c[2, "Mean Sq"],
    f = tab_c[1, "F value"],
    p = tab_c[1, "Pr(>F)"]
  ),
  paired_mmr = list(
    estimate = unname(pt_paired$estimate),
    statistic = unname(pt_paired$statistic),
    df = unname(pt_paired$parameter),
    p = pt_paired$p.value,
    se = pt_paired$stderr
  ),
  paired_bp = list(
    estimate = unname(pt_bp$estimate),
    statistic = unname(pt_bp$statistic),
    df = unname(pt_bp$parameter),
    p = pt_bp$p.value
  ),
  welch_waist = list(
    estimate = unname(wt_welch$estimate[1] - wt_welch$estimate[2]),
    statistic = unname(wt_welch$statistic),
    df = unname(wt_welch$parameter),
    p = wt_welch$p.value,
    se = wt_welch$stderr
  ),
  pooled_waist = list(
    statistic = unname(wt_pool$statistic),
    df = unname(wt_pool$parameter),
    p = wt_pool$p.value
  ),
  bmi_summary = bmi_sum,
  bmi_t_mu25 = list(statistic = unname(bmi_t$statistic), df = unname(bmi_t$parameter), p = bmi_t$p.value, mean = unname(bmi_t$estimate)),
  sleep_summary = sleep_sum,
  sleep_ci = list(mean = unname(sleep_ci$estimate), lower = sleep_ci$conf.int[1], upper = sleep_ci$conf.int[2], df = unname(sleep_ci$parameter)),
  one_prop_108_150_p08 = list(phat = phat, z = z1, p = p1, se = sqrt(0.8 * 0.2 / 150)),
  two_prop_108_150_131_160 = list(diff = p_a - p_b, se = sqrt(p_pool * (1 - p_pool) * (1 / 150 + 1 / 160)), z = z2, p = p2),
  gof_equal = list(statistic = unname(gof$statistic), df = unname(gof$parameter), p = gof$p.value, n = sum(gof_obs)),
  gof_days = list(statistic = unname(gof2$statistic), df = unname(gof2$parameter), p = gof2$p.value, n = sum(gof2_obs)),
  chisq_happiness = list(statistic = unname(chi_ind$statistic), df = unname(chi_ind$parameter), p = chi_ind$p.value)
)

# Bikeshare 50k summary of DurationMin
bike <- read.csv(file.path(data_dir, "bikeshare-50k.csv"), stringsAsFactors = FALSE)
bike_sum <- summary_vec(bike$DurationMin)

# Sprint 2A probability calculators and optional Tukey HSD
probability <- list(
  normal_left_70_65_4 = pnorm(70, 65, 4),
  normal_right_70_65_4 = 1 - pnorm(70, 65, 4),
  normal_between_60_70_65_4 = pnorm(70, 65, 4) - pnorm(60, 65, 4),
  normal_outside_60_70_65_4 = 1 - (pnorm(70, 65, 4) - pnorm(60, 65, 4)),
  normal_inverse_left_975_100_15 = qnorm(0.975, 100, 15),
  t_left_1_5_10 = pt(1.5, 10),
  t_inverse_right_05_12 = qt(0.95, 12),
  chisq_left_5_4 = pchisq(5, 4),
  chisq_inverse_right_05_6 = qchisq(0.95, 6),
  f_left_2_5_10 = pf(2, 5, 10),
  f_inverse_right_05_3_20 = qf(0.95, 3, 20),
  binom_left_5_10_0_5 = pbinom(5, 10, 0.5),
  binom_right_6_10_0_5 = 1 - pbinom(5, 10, 0.5),
  binom_between_4_6_10_0_5 = pbinom(6, 10, 0.5) - pbinom(3, 10, 0.5),
  binom_inverse_90_20_0_4 = qbinom(0.9, 20, 0.4)
)

chick_tukey <- TukeyHSD(aov(weight ~ feed, data = chick_long))$feed

payload <- list(
  generated_by = paste(R.version$major, R.version$minor, sep = "."),
  distributions = dist,
  quartiles = quartiles,
  nist_univariate = nist_univ,
  nist_regression = nist_reg,
  nist_anova = nist_anova,
  course = course,
  bikeshare_50k_duration = bike_sum,
  probability = probability,
  tukey_chick = list(
    horsebean_linseed = list(
      diff = unname(chick_tukey["Linseed-Horsebean", "diff"]),
      p = unname(chick_tukey["Linseed-Horsebean", "p adj"]),
      lower = unname(chick_tukey["Linseed-Horsebean", "lwr"]),
      upper = unname(chick_tukey["Linseed-Horsebean", "upr"])
    )
  ),
  tukey_ptukey_3_5_3_20 = ptukey(3.5, 3, 20)
)

json <- jsonlite::toJSON(payload, auto_unbox = TRUE, digits = 16, pretty = TRUE, na = "null")
writeLines(json, file.path(out_dir, "r-reference.json"))
cat("Wrote", file.path(out_dir, "r-reference.json"), "\n")
