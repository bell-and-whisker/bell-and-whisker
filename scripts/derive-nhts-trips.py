#!/usr/bin/env python3
"""Derive the NHTS teaching sample and 50,000-row benchmark CSVs.

Reads the 2025 NHTS public-use trip file (trippub.csv) from the FHWA CSV
package and writes:
  public/datasets/nhts-trips.csv       60-row course sample
  public/datasets/nhts-trips-50k.csv   50,000-row benchmark extract

Do not commit the raw zip or trippub.csv.
"""
from __future__ import annotations

import csv
import sys
import zipfile
from pathlib import Path

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else "trippub.csv")
SAMPLE_OUT = Path("public/datasets/nhts-trips.csv")
BENCH_OUT = Path("public/datasets/nhts-trips-50k.csv")
COLUMNS = ["ModeGroup", "TripPurpose", "TimeOfDay", "DurationMin", "DistanceMi"]

VEHICLE = {"01", "02"}
TRANSIT = {"03", "04"}
WALK_BIKE = {"05", "06"}


def time_of_day(hhmm: str) -> str | None:
    if len(hhmm) != 4 or not hhmm.isdigit():
        return None
    hour = int(hhmm[:2])
    minute = int(hhmm[2:])
    if hour > 23 or minute > 59:
        return None
    if 5 <= hour < 11:
        return "Morning"
    if 11 <= hour < 16:
        return "Midday"
    if 16 <= hour < 21:
        return "Evening"
    return "Night"


def mode_group(code: str) -> str | None:
    if code in VEHICLE:
        return "Vehicle"
    if code in TRANSIT:
        return "Transit"
    if code in WALK_BIKE:
        return "Walk or bike"
    return None


def open_rows(path: Path):
    if path.suffix == ".zip":
        zf = zipfile.ZipFile(path)
        name = next(n for n in zf.namelist() if n.lower().endswith("trippub.csv"))
        text = zf.read(name).decode("utf-8-sig")
        return csv.DictReader(text.splitlines())
    return csv.DictReader(path.open(newline="", encoding="utf-8-sig"))


def valid_rows(path: Path) -> list[tuple[str, str, str, int, float]]:
    rows: list[tuple[str, str, str, int, float]] = []
    for rec in open_rows(path):
        try:
            duration = float(rec["TRVLCMIN"])
            miles = float(rec["TRPMILES"])
        except (KeyError, ValueError):
            continue
        if duration <= 0 or duration > 24 * 60 or miles < 0:
            continue
        mode = mode_group(rec.get("TRIPMODE", ""))
        tod = time_of_day(rec.get("STRTTIME", ""))
        if not mode or not tod:
            continue
        purpose = "Work" if rec.get("TRIPPURP") == "01" else "Other"
        rows.append((mode, purpose, tod, int(round(duration)), round(miles, 2)))
    return rows


def teaching_sample(rows: list[tuple[str, str, str, int, float]], n: int = 60) -> list[tuple[str, str, str, int, float]]:
    """Build a 60-row sample that keeps skew, outliers, and every teaching category.

    The classroom sample uses trips of at most 180 minutes so one or two
    multi-hour records do not dominate the histogram. The 50k benchmark keeps
    the published durations, including those longer trips.
    """
    pool = [row for row in rows if row[3] <= 180]
    chosen: list[tuple[str, str, str, int, float]] = []
    seen: set[tuple[str, str, str, int, float]] = set()

    def add(row: tuple[str, str, str, int, float]) -> None:
        if row in seen or len(chosen) >= n:
            return
        chosen.append(row)
        seen.add(row)

    # Keep two longer trips so boxplots still show outliers.
    long_trips = [row for row in sorted(pool, key=lambda r: r[3], reverse=True) if row[3] >= 90]
    for row in long_trips[:2]:
        add(row)

    # Cover every mode, purpose, and time-of-day combination that exists.
    buckets: dict[tuple[str, str, str], list[tuple[str, str, str, int, float]]] = {}
    for row in pool:
        buckets.setdefault((row[0], row[1], row[2]), []).append(row)
    for key in sorted(buckets):
        add(buckets[key][0])
        if len(buckets[key]) > 1:
            add(buckets[key][len(buckets[key]) // 2])

    step = max(1, len(pool) // n)
    for i in range(0, len(pool), step):
        add(pool[i])
        if len(chosen) >= n:
            break
    for row in pool:
        add(row)
        if len(chosen) >= n:
            break
    return chosen[:n]


def write_csv(path: Path, rows: list[tuple[str, str, str, int, float]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(COLUMNS)
        w.writerows(rows)
    print(f"wrote {len(rows)} rows to {path}")


def main() -> None:
    rows = valid_rows(RAW)
    if len(rows) < 50000:
        raise SystemExit(f"need at least 50,000 valid trips, found {len(rows)}")
    write_csv(BENCH_OUT, rows[:50000])
    write_csv(SAMPLE_OUT, teaching_sample(rows, 60))


if __name__ == "__main__":
    main()
