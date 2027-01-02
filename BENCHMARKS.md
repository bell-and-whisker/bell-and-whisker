# Benchmarks

Gate 1 targets, measured in Playwright Chromium with 4× CPU throttling as a stand-in for a low-end Chromebook.

| Metric | Result | Target |
|---|---:|---:|
| Load 50,000-row NHTS CSV (wall clock, includes navigation) | 674 ms | < 1500 ms |
| Parse and first grid paint (in-app timer) | 192.8 ms | < 1500 ms |
| Summary measures + histogram on DurationMin (in-app timer) | 113.2 ms | < 300 ms |

Recorded 2027-01-02T14:40:30.515Z. CPU throttle 4×. Rows: 50000.

The in-app timers are the Gate 1 measurements. Wall-clock load includes Playwright navigation and is reported for context.
