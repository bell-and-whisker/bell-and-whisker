# Bell and Whisker

![Bell and Whisker logo](assets/logo/bell_and_whisker_logo.png)

Free, accessible, browser-only statistics for Introduction to Statistics.

Bell and Whisker runs entirely in the browser. It does not use accounts, cookies, analytics, or third-party CDNs. Student data stays on the device.

## Preview

The production site is `https://bellandwhisker.com`. The Pages build uses the site root. Old `https://bell-and-whisker.github.io/bell-and-whisker/` links redirect there, and the path plus query string, including `?data=` and share links, stay on the redirected URL. The site stays marked `noindex` with a `robots.txt` disallow so search engines should not list it. DNS and Pages steps are in `docs/custom-domain.md`. Do not merge the domain change until DNS resolves to GitHub Pages.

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
