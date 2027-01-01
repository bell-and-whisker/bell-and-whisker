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
      zcrit <- qnorm(0.975)
      mu <- mean(x[is.finite(x)])
      item$z_ci_sigma1 <- list(lower = mu - zcrit * zz_se, upper = mu + zcrit * zz_se)
    }
    cols[[nm]] <- item
  }
  categories <- list()
  for (nm in names(df)) {
    vals <- df[[nm]]
    vals <- vals[!is.na(vals) & nzchar(trimws(as.character(vals)))]
    item <- list()
    if (length(vals) >= 1) {
      success <- names(sort(table(vals), decreasing = TRUE))[1]
      xx <- sum(as.character(vals) == success)
      nn <- length(vals)
      if (nn >= 1 && xx > 0 && xx < nn) {
        phat <- xx / nn
        z <- (phat - 0.5) / sqrt(0.5 * 0.5 / nn)
        se <- sqrt(phat * (1 - phat) / nn)
        zc <- qnorm(0.975)
        item$one_prop <- list(success = success, x = xx, n = nn, phat = phat, z = z, p = 2 * (1 - pnorm(abs(z))), wald_lower = phat - zc * se, wald_upper = phat + zc * se)
      }
    }
    if (length(vals) >= 2) {
      obs <- as.numeric(table(vals))
      if (length(obs) >= 2 && sum(obs) > 0) {
        gt <- suppressWarnings(chisq.test(obs, correct = FALSE))
        item$gof <- list(statistic = unname(gt$statistic), df = unname(gt$parameter), p = gt$p.value, n = sum(obs), small = any(gt$expected < 5))
      }
    }
    if (length(item)) categories[[nm]] <- item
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
        model <- data.frame(x = x[ok], y = y[ok])
        fit <- lm(y ~ x, data = model)
        s <- summary(fit)
        at <- data.frame(x = mean(model$x))
        key <- paste(use[i], use[j], sep = "__")
        pairs[[key]] <- list(
          x = use[i], y = use[j], n = sum(ok),
          r = unname(cor(model$x, model$y)),
          intercept = unname(coef(fit)[1]),
          slope = unname(coef(fit)[2]),
          slope_se = unname(s$coefficients[2, 2]),
          slope_t = unname(s$coefficients[2, 3]),
          slope_p = unname(s$coefficients[2, 4]),
          residual_sd = s$sigma,
          slope_ci_lower = unname(confint(fit)[2, 1]),
          slope_ci_upper = unname(confint(fit)[2, 2]),
          xbar = mean(model$x),
          mean_ci_lower = unname(predict(fit, newdata = at, interval = "confidence")[1, "lwr"]),
          mean_ci_upper = unname(predict(fit, newdata = at, interval = "confidence")[1, "upr"]),
          pi_lower = unname(predict(fit, newdata = at, interval = "prediction")[1, "lwr"]),
          pi_upper = unname(predict(fit, newdata = at, interval = "prediction")[1, "upr"])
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
  two_sample <- NULL
  if (length(numeric_names) >= 2) {
    a <- num(df[[numeric_names[1]]])
    b <- num(df[[numeric_names[2]]])
    a <- a[is.finite(a)]
    b <- b[is.finite(b)]
    if (length(a) >= 2 && length(b) >= 2 && sd(a) > 0 && sd(b) > 0) {
      welch <- t.test(a, b, var.equal = FALSE)
      pooled <- t.test(a, b, var.equal = TRUE)
      two_sample <- list(
        a = numeric_names[1], b = numeric_names[2],
        welch = list(statistic = unname(welch$statistic), df = unname(welch$parameter), p = welch$p.value, lower = welch$conf.int[1], upper = welch$conf.int[2]),
        pooled = list(statistic = unname(pooled$statistic), df = unname(pooled$parameter), p = pooled$p.value, lower = pooled$conf.int[1], upper = pooled$conf.int[2])
      )
    }
  }
  paired <- NULL
  if (length(numeric_names) >= 2) {
    a <- num(df[[numeric_names[1]]])
    b <- num(df[[numeric_names[2]]])
    ok <- is.finite(a) & is.finite(b)
    if (sum(ok) >= 2 && sd(a[ok] - b[ok]) > 0) {
      ptst <- t.test(a[ok], b[ok], paired = TRUE)
      paired <- list(
        a = numeric_names[1], b = numeric_names[2], n = sum(ok),
        statistic = unname(ptst$statistic), df = unname(ptst$parameter), p = ptst$p.value,
        estimate = unname(ptst$estimate), lower = ptst$conf.int[1], upper = ptst$conf.int[2]
      )
    }
  }
  two_prop <- NULL
  cat_all <- names(df)
  if (length(cat_all) >= 2) {
    c1 <- as.character(df[[cat_all[1]]])
    c2 <- as.character(df[[cat_all[2]]])
    c1 <- c1[!is.na(c1) & nzchar(trimws(c1))]
    c2 <- c2[!is.na(c2) & nzchar(trimws(c2))]
    if (length(c1) && length(c2)) {
      s1 <- names(sort(table(c1), decreasing = TRUE))[1]
      s2 <- names(sort(table(c2), decreasing = TRUE))[1]
      x1 <- sum(c1 == s1); n1 <- length(c1); x2 <- sum(c2 == s2); n2 <- length(c2)
      pooled_p <- (x1 + x2) / (n1 + n2)
      if (pooled_p > 0 && pooled_p < 1 && n1 > 0 && n2 > 0) {
        diff <- x1 / n1 - x2 / n2
        se <- sqrt(pooled_p * (1 - pooled_p) * (1 / n1 + 1 / n2))
        z <- diff / se
        p1 <- x1 / n1; p2 <- x2 / n2
        se_u <- sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
        zc <- qnorm(0.975)
        two_prop <- list(
          col1 = cat_all[1], col2 = cat_all[2], success1 = s1, success2 = s2,
          x1 = x1, n1 = n1, x2 = x2, n2 = n2, diff = diff, z = z, p = 2 * (1 - pnorm(abs(z))),
          wald_lower = diff - zc * se_u, wald_upper = diff + zc * se_u
        )
      }
    }
  }
  independence <- NULL
  if (length(cat_names) == 1 && length(numeric_names) >= 2) {
    counts <- as.matrix(df[, numeric_names, drop = FALSE])
    storage.mode(counts) <- "numeric"
    if (nrow(counts) >= 2 && ncol(counts) >= 2 && all(is.finite(counts)) && all(counts >= 0) && sum(counts) > 0) {
      ct <- suppressWarnings(chisq.test(counts, correct = FALSE))
      independence <- list(
        row = cat_names[1], col = paste(numeric_names, collapse = ","),
        statistic = unname(ct$statistic), df = unname(ct$parameter), p = ct$p.value,
        n = sum(counts), small = any(ct$expected < 5), layout = "summary"
      )
    }
  }
  if (is.null(independence) && length(cat_names) >= 2) {
    r <- as.character(df[[cat_names[1]]])
    c <- as.character(df[[cat_names[2]]])
    ok <- !is.na(r) & !is.na(c) & nzchar(trimws(r)) & nzchar(trimws(c))
    tab <- table(r[ok], c[ok])
    if (nrow(tab) >= 2 && ncol(tab) >= 2 && nrow(tab) < sum(ok) && ncol(tab) < sum(ok)) {
      ct <- suppressWarnings(chisq.test(tab, correct = FALSE))
      independence <- list(
        row = cat_names[1], col = cat_names[2],
        statistic = unname(ct$statistic), df = unname(ct$parameter), p = ct$p.value,
        n = sum(tab), small = any(ct$expected < 5)
      )
    }
  }
  datasets[[entry$slug]] <- list(
    columns = cols, categories = categories, pairs = pairs, anova = anova,
    two_sample = two_sample, paired = paired, two_prop = two_prop, independence = independence
  )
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
