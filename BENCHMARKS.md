# Benchmarks

Low-end Chromebook proxy: Playwright Chromium with 6× CPU throttling and Chrome Slow 4G (1.6 Mbps down, 750 Kbps up, 150 ms latency).

| Metric | Result | Target |
|---|---:|---:|
| Cold first usable, Slow 4G | 1410 ms | < 3000 ms |
| Warm reload, Slow 4G | 292 ms | < 3000 ms |
| Load 50,000-row NHTS grid | 900 ms | < 3000 ms |
| Histogram | 548 ms | < 3000 ms |
| Boxplot | 400 ms | < 3000 ms |
| Dotplot | 534 ms | < 3000 ms |
| Bar chart | 676 ms | < 3000 ms |
| Pie chart | 525 ms | < 3000 ms |
| Scatterplot | 590 ms | < 3000 ms |
| Regression and residual plot | 604 ms | < 3000 ms |
| Normal probability plot | 546 ms | < 3000 ms |
| Time-series plot | 364 ms | < 3000 ms |
| Quick summary interaction | 236 ms | < 300 ms |

Recorded 2027-01-01T07:58:46.057Z. CPU throttle 6×. Network Slow 4G. Browser Chromium.

Earlier proxy on this project: cold 1360 ms, warm 255 ms, 50,000-row grid 957 ms. The rerun stayed inside the same budgets. Cold and warm times moved by a few tens of milliseconds, which is within run-to-run timing noise on the test machine. The 50,000-row grid was faster than the earlier 957 ms.

The earlier Gate 1 check at 4× CPU without network throttling remains in `tests/e2e/benchmark.spec.ts`. The numbers above are the Chromebook proxy required for this sweep.
