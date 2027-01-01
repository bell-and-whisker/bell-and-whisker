# Benchmarks

Low-end Chromebook proxy: Playwright Chromium with 6× CPU throttling and Chrome Slow 4G (1.6 Mbps down, 750 Kbps up, 150 ms latency).

| Metric | Result | Target |
|---|---:|---:|
| Cold first usable, Slow 4G | 1360 ms | < 3000 ms |
| Warm reload, Slow 4G | 255 ms | < 3000 ms |
| Load 50,000-row NHTS grid | 957 ms | < 3000 ms |
| Histogram | 454 ms | < 3000 ms |
| Boxplot | 448 ms | < 3000 ms |
| Dotplot | 378 ms | < 3000 ms |
| Bar chart | 381 ms | < 3000 ms |
| Pie chart | 388 ms | < 3000 ms |
| Scatterplot | 483 ms | < 3000 ms |
| Regression and residual plot | 447 ms | < 3000 ms |
| Normal probability plot | 406 ms | < 3000 ms |
| Time-series plot | 419 ms | < 3000 ms |
| Quick summary interaction | 182 ms | < 300 ms |

Recorded 2027-01-01T01:57:51.694Z. CPU throttle 6×. Network Slow 4G. Browser Chromium.

The earlier Gate 1 check at 4× CPU without network throttling remains in `tests/e2e/benchmark.spec.ts`. The numbers above are the Chromebook proxy required for this sweep.
