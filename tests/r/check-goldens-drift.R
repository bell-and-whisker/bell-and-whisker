#!/usr/bin/env Rscript
# Compare committed goldens/goldens.json with a freshly regenerated copy.
#
# Exact 17-digit JSON is not portable across BLAS/LAPACK builds even when the
# workflow pins R 4.5.0. ANOVA and lm() can differ in the last few ULPs
# (observed CI drift was ~5e-16 relative). This check therefore:
#   - requires identical JSON structure, keys, strings, and booleans
#   - accepts numeric leaves when
#       abs(a - b) <= max(ABS_TOL, REL_TOL * max(abs(a), abs(b)))
#     with REL_TOL = 1e-10 and ABS_TOL = 1e-12
#
# Those tolerances are far tighter than any displayed 2–6 decimal place, so a
# real procedure change still fails. Byte-identical git diff is not the gate.
#
# Usage:
#   Rscript tests/r/check-goldens-drift.R committed.json regenerated.json

REL_TOL <- 1e-10
ABS_TOL <- 1e-12

user_lib <- path.expand("~/R/library")
if (dir.exists(user_lib)) {
  .libPaths(c(user_lib, .libPaths()))
}
if (!requireNamespace("jsonlite", quietly = TRUE)) {
  stop("Package 'jsonlite' is required. Install with: install.packages('jsonlite')")
}

args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 2) {
  stop("Usage: Rscript tests/r/check-goldens-drift.R committed.json regenerated.json")
}

committed_path <- args[[1]]
regenerated_path <- args[[2]]
if (!file.exists(committed_path)) stop("Committed goldens not found: ", committed_path)
if (!file.exists(regenerated_path)) stop("Regenerated goldens not found: ", regenerated_path)

committed <- jsonlite::fromJSON(committed_path, simplifyVector = FALSE)
regenerated <- jsonlite::fromJSON(regenerated_path, simplifyVector = FALSE)

failures <- character()

is_number <- function(x) {
  is.numeric(x) && length(x) == 1 && !is.logical(x)
}

numbers_close <- function(a, b) {
  if (is.na(a) && is.na(b)) return(TRUE)
  if (is.na(a) || is.na(b)) return(FALSE)
  if (!is.finite(a) || !is.finite(b)) return(identical(a, b))
  abs(a - b) <= max(ABS_TOL, REL_TOL * max(abs(a), abs(b)))
}

walk <- function(expected, actual, path) {
  if (is.null(expected) || is.null(actual)) {
    if (!is.null(expected) || !is.null(actual)) {
      failures <<- c(failures, paste0(path, ": null mismatch"))
    }
    return(invisible(NULL))
  }

  if (is_number(expected) || is_number(actual)) {
    if (!is_number(expected) || !is_number(actual)) {
      failures <<- c(failures, paste0(path, ": expected a number"))
      return(invisible(NULL))
    }
    if (!numbers_close(expected, actual)) {
      failures <<- c(
        failures,
        sprintf(
          "%s: committed %.17g regenerated %.17g (abs diff %.3g)",
          path, expected, actual, abs(expected - actual)
        )
      )
    }
    return(invisible(NULL))
  }

  if (is.character(expected) || is.logical(expected) || is.character(actual) || is.logical(actual)) {
    if (!identical(expected, actual)) {
      failures <<- c(
        failures,
        paste0(path, ": committed ", paste(expected, collapse = ","),
               " regenerated ", paste(actual, collapse = ","))
      )
    }
    return(invisible(NULL))
  }

  if (is.list(expected) || is.list(actual)) {
    if (!is.list(expected) || !is.list(actual)) {
      failures <<- c(failures, paste0(path, ": structure mismatch"))
      return(invisible(NULL))
    }
    expected_names <- names(expected)
    actual_names <- names(actual)
    if (is.null(expected_names) && is.null(actual_names)) {
      if (length(expected) != length(actual)) {
        failures <<- c(
          failures,
          sprintf("%s: length committed %d regenerated %d", path, length(expected), length(actual))
        )
        return(invisible(NULL))
      }
      for (i in seq_along(expected)) {
        walk(expected[[i]], actual[[i]], sprintf("%s[%d]", path, i))
      }
      return(invisible(NULL))
    }
    if (is.null(expected_names) || is.null(actual_names)) {
      failures <<- c(failures, paste0(path, ": named/unnamed list mismatch"))
      return(invisible(NULL))
    }
    missing <- setdiff(expected_names, actual_names)
    extra <- setdiff(actual_names, expected_names)
    if (length(missing)) {
      failures <<- c(failures, paste0(path, ": missing keys ", paste(missing, collapse = ", ")))
    }
    if (length(extra)) {
      failures <<- c(failures, paste0(path, ": extra keys ", paste(extra, collapse = ", ")))
    }
    for (key in intersect(expected_names, actual_names)) {
      walk(expected[[key]], actual[[key]], paste0(path, ".", key))
    }
    return(invisible(NULL))
  }

  if (!identical(expected, actual)) {
    failures <<- c(failures, paste0(path, ": value mismatch"))
  }
  invisible(NULL)
}

walk(committed, regenerated, "$")

if (length(failures)) {
  cat("Goldens drifted beyond numeric tolerance REL_TOL=", REL_TOL, " ABS_TOL=", ABS_TOL, "\n", sep = "")
  cat(paste(failures, collapse = "\n"), "\n")
  quit(status = 1)
}

cat(
  "Goldens match within REL_TOL=", REL_TOL, " ABS_TOL=", ABS_TOL,
  " (", regenerated_path, " vs ", committed_path, ")\n",
  sep = ""
)
