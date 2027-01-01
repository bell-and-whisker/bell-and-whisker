# Bell and Whisker

![Bell and Whisker logo](assets/logo/bell_and_whisker_logo.png)

Free, accessible, browser-only statistics for Introduction to Statistics (STAT C1000).

Bell and Whisker runs entirely in the browser. It does not use accounts, cookies, analytics, or third-party CDNs. Student data stays on the device.

## Preview

A public test deployment is published at `https://bell-and-whisker.github.io/bell-and-whisker/` after a push to `main`. This is a preview for checking the build. It is not linked from the course, and it is marked `noindex` with a `robots.txt` disallow so search engines should not list it.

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
- Documentation, course-authored data, and the logo: CC BY 4.0 (`LICENSE-docs`)
- Logo files and regeneration notes: `assets/logo/`
- Dataset sources: `datasets/ATTRIBUTION.md`

Bell and Whisker is an independent open-source educational tool, not affiliated with or endorsed by Pearson or StatCrunch.

## UI contract

Menu paths for ui-v1 are listed in `docs/menu-paths.md`. Statistical defaults are listed in `docs/STAT-METHODS.md`.

Embedding notes are in `docs/embedding.md`. The accessibility statement and VPAT draft are in `docs/accessibility-statement.md` and `docs/vpat-2.5-acr.md`. Dataset sources and licenses are in `docs/datasets.md`.
