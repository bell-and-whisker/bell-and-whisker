#!/usr/bin/env python3
"""Derive the 50,000-row Capital Bikeshare benchmark CSV.

Reads the public January 2024 trip file and writes public/datasets/bikeshare-50k.csv.
Do not commit the raw zip or the raw monthly CSV.
"""
import csv
import math
import sys
import zipfile
from datetime import datetime
from pathlib import Path

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else "202401-capitalbikeshare-tripdata.csv")
OUT = Path("public/datasets/bikeshare-50k.csv")


def haversine_mi(lat1, lon1, lat2, lon2):
    radius = 3958.7613
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * radius * math.asin(min(1.0, math.sqrt(a)))


def time_of_day(hour):
    if 5 <= hour < 11:
        return "Morning"
    if 11 <= hour < 16:
        return "Midday"
    if 16 <= hour < 21:
        return "Evening"
    return "Night"


def open_rows(path: Path):
    if path.suffix == ".zip":
        zf = zipfile.ZipFile(path)
        name = next(n for n in zf.namelist() if n.endswith(".csv") and not n.startswith("__MACOSX"))
        text = zf.read(name).decode("utf-8-sig")
        return csv.DictReader(text.splitlines())
    return csv.DictReader(path.open(newline="", encoding="utf-8-sig"))


def main():
    rows = []
    for rec in open_rows(RAW):
        try:
            start = datetime.strptime(rec["started_at"], "%Y-%m-%d %H:%M:%S")
            end = datetime.strptime(rec["ended_at"], "%Y-%m-%d %H:%M:%S")
            dur = (end - start).total_seconds() / 60.0
            if dur <= 0 or dur > 24 * 60:
                continue
            dist = haversine_mi(
                float(rec["start_lat"]), float(rec["start_lng"]),
                float(rec["end_lat"]), float(rec["end_lng"]),
            )
        except (KeyError, ValueError):
            continue
        rider = "Member" if rec.get("member_casual") == "member" else "Casual"
        bike = {
            "classic_bike": "Classic",
            "electric_bike": "Electric",
            "docked_bike": "Docked",
        }.get(rec.get("rideable_type", ""), rec.get("rideable_type", ""))
        rows.append((rider, bike, time_of_day(start.hour), round(dur, 2), round(dist, 2)))
        if len(rows) >= 50000:
            break
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["RiderType", "BikeType", "TimeOfDay", "DurationMin", "DistanceMi"])
        w.writerows(rows)
    print(f"wrote {len(rows)} rows to {OUT}")


if __name__ == "__main__":
    main()
