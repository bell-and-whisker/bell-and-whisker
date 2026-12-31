# Bell and Whisker

Free, accessible, browser-only statistics for Introduction to Statistics (STAT C1000).

Bell and Whisker runs entirely in the browser. It does not use accounts, cookies, analytics, or third-party CDNs. Student data stays on the device.

## Develop

```bash
npm ci
npm test
npm run dev
```

Reference fixtures are generated with R:

```bash
Rscript scripts/generate-references.R
```

End-to-end accessibility checks:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

## Licenses

- Application code: MIT (`LICENSE`)
- Documentation and course-authored data: CC BY 4.0 (`LICENSE-docs`)
- Dataset sources: `datasets/ATTRIBUTION.md`

Bell and Whisker is an independent open-source educational tool, not affiliated with or endorsed by Pearson or StatCrunch.

## UI contract

Menu paths for ui-v1 are listed in `docs/menu-paths.md`. Statistical defaults are listed in `docs/STAT-METHODS.md`.
