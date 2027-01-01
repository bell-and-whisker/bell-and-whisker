#!/usr/bin/env Rscript
# Correctness fixtures for every bundled dataset. Quartiles use the textbook locator.

args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args, value = TRUE)
script_dir <- if (length(file_arg)) dirname(sub("^--file=", "", file_arg)) else "scripts"
root <- normalizePath(file.path(script_dir, ".."))
data_dir <- file.path(root, "public", "datasets")
out_dir <- file.path(root, "tests", "fixtures")
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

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

num <- function(x) suppressWarnings(as.numeric(x))

summary_vec <- function(x) {
  x <- x[is.finite(x)]
  n <- length(x)
  if (n == 0) return(list(n = 0))
  list(
    n = n,
    mean = mean(x),
    variance = if (n >= 2) var(x) else NA_real_,
    sd = if (n >= 2) sd(x) else NA_real_,
    se = if (n >= 2) sd(x) / sqrt(n) else NA_real_,
    median = locator_quantile(x, 0.5),
    q1 = locator_quantile(x, 0.25),
    q3 = locator_quantile(x, 0.75),
    min = min(x),
    max = max(x)
  )
}

manifest <- jsonlite::fromJSON(file.path(data_dir, "manifest.json"), simplifyVector = FALSE)
datasets <- list()

for (entry in manifest$datasets) {
  if (!is.null(entry$replacedBy) || is.null(entry$file) || !nzchar(entry$file)) next
  path <- file.path(data_dir, entry$file)
  if (!file.exists(path)) next
  df <- read.csv(path, stringsAsFactors = FALSE, check.names = FALSE)
  cols <- list()
  numeric_names <- character()
  for (nm in names(df)) {
    x <- num(df[[nm]])
    if (sum(is.finite(x)) == 0) next
    numeric_names <- c(numeric_names, nm)
    item <- list(summary = summary_vec(x))
    if (sum(is.finite(x)) >= 2 && sd(x[is.finite(x)]) > 0) {
      tt <- t.test(x, mu = 0)
      item$t_mu0 <- list(statistic = unname(tt$statistic), df = unname(tt$parameter), p = tt$p.value, mean = unname(tt$estimate))
      ci <- t.test(x)
      item$t_ci <- list(lower = ci$conf.int[1], upper = ci$conf.int[2])
      zz_se <- 1 / sqrt(sum(is.finite(x)))
      z <- mean(x[is.finite(x)]) / zz_se
      item$z_mu0_sigma1 <- list(statistic = z, p = 2 * (1 - pnorm(abs(z))), se = zz_se)
    }
    cols[[nm]] <- item
  }
  pairs <- list()
  if (length(numeric_names) >= 2) {
    # Cap pair checks so the 50k file stays cheap: first 4 numeric columns.
    use <- numeric_names[seq_len(min(4, length(numeric_names)))]
    for (i in seq_len(length(use) - 1)) {
      for (j in (i + 1):length(use)) {
        x <- num(df[[use[i]]])
        y <- num(df[[use[j]]])
        ok <- is.finite(x) & is.finite(y)
        if (sum(ok) < 3 || sd(x[ok]) == 0) next
        fit <- lm(y[ok] ~ x[ok])
        s <- summary(fit)
        key <- paste(use[i], use[j], sep = "__")
        pairs[[key]] <- list(
          x = use[i], y = use[j], n = sum(ok),
          r = unname(cor(x[ok], y[ok])),
          intercept = unname(coef(fit)[1]),
          slope = unname(coef(fit)[2]),
          slope_se = unname(s$coefficients[2, 2]),
          slope_t = unname(s$coefficients[2, 3]),
          slope_p = unname(s$coefficients[2, 4]),
          residual_sd = s$sigma
        )
      }
    }
  }
  anova <- NULL
  cat_names <- names(df)[vapply(df, function(col) sum(is.finite(num(col))) == 0, logical(1))]
  if (length(numeric_names) >= 1 && length(cat_names) >= 1) {
    y <- num(df[[numeric_names[1]]])
    g <- df[[cat_names[1]]]
    ok <- is.finite(y) & !is.na(g) & nzchar(trimws(as.character(g)))
    if (length(unique(g[ok])) >= 2 && sum(ok) > length(unique(g[ok]))) {
      fit <- try(aov(y[ok] ~ factor(g[ok])), silent = TRUE)
      if (!inherits(fit, "try-error")) {
        tab <- summary(fit)[[1]]
        if (is.finite(tab[2, "Mean Sq"]) && tab[2, "Mean Sq"] > 0) {
          anova <- list(
            response = numeric_names[1], group = cat_names[1],
            df_between = tab[1, "Df"], df_within = tab[2, "Df"],
            f = tab[1, "F value"], p = tab[1, "Pr(>F)"]
          )
        }
      }
    }
  }
  if (is.null(anova) && length(numeric_names) >= 2) {
    pieces <- lapply(numeric_names, function(nm) {
      y <- num(df[[nm]])
      data.frame(y = y[is.finite(y)], g = nm, stringsAsFactors = FALSE)
    })
    long <- do.call(rbind, pieces)
    if (nrow(long) > length(numeric_names)) {
      fit <- try(aov(y ~ factor(g), data = long), silent = TRUE)
      if (!inherits(fit, "try-error")) {
        tab <- summary(fit)[[1]]
        if (is.finite(tab[2, "Mean Sq"]) && tab[2, "Mean Sq"] > 0) {
          anova <- list(
            response = "wide-columns", group = paste(numeric_names, collapse = ","),
            df_between = tab[1, "Df"], df_within = tab[2, "Df"],
            f = tab[1, "F value"], p = tab[1, "Pr(>F)"]
          )
        }
      }
    }
  }
  datasets[[entry$slug]] <- list(columns = cols, pairs = pairs, anova = anova)
}

prob <- list()
for (x in c(-8, -3, -1.96, -1, 0, 1, 1.6448536269514722, 1.96, 3, 8)) {
  prob[[paste0("pnorm_", x)]] <- pnorm(x)
  prob[[paste0("pnorm_upper_", x)]] <- 1 - pnorm(x)
}
for (p in c(1e-12, 0.001, 0.025, 0.05, 0.5, 0.95, 0.975, 0.999, 1 - 1e-12)) {
  prob[[paste0("qnorm_", p)]] <- qnorm(p)
}
for (df in c(0.5, 1, 2, 10, 40)) {
  prob[[paste0("pt_1_", df)]] <- pt(1, df)
  prob[[paste0("qt_975_", df)]] <- qt(0.975, df)
  prob[[paste0("pchisq_3_", df)]] <- pchisq(3, df)
  prob[[paste0("qchisq_95_", df)]] <- qchisq(0.95, df)
}
for (pair in list(c(0.5, 0.5), c(1, 1), c(2, 15), c(5, 20))) {
  prob[[paste0("pf_2_", pair[1], "_", pair[2])]] <- pf(2, pair[1], pair[2])
  prob[[paste0("qf_95_", pair[1], "_", pair[2])]] <- qf(0.95, pair[1], pair[2])
}
prob$pbinom_4_10_0.5 <- pbinom(4, 10, 0.5)
prob$pbinom_5_10_0.5 <- pbinom(5, 10, 0.5)
prob$dbinom_5_10_0.5 <- dbinom(5, 10, 0.5)
prob$pbinom_lt_5_10_0.5 <- pbinom(4, 10, 0.5)
prob$pbinom_gt_5_10_0.5 <- 1 - pbinom(5, 10, 0.5)
prob$qbinom_90_20_0.4 <- qbinom(0.9, 20, 0.4)
prob$pbinom_0_n0_p05 <- pbinom(0, 0, 0.5)
prob$dbinom_0_20_0 <- dbinom(0, 20, 0)
prob$dbinom_20_20_1 <- dbinom(20, 20, 1)

payload <- list(
  generated_by = paste(R.version$major, R.version$minor, sep = "."),
  datasets = datasets,
  probability = prob
)
json <- jsonlite::toJSON(payload, auto_unbox = TRUE, digits = 16, pretty = FALSE, na = "null", null = "null")
writeLines(json, file.path(out_dir, "correctness-reference.json"))
cat("Wrote", file.path(out_dir, "correctness-reference.json"), "\n")
