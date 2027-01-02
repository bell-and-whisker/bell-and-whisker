# Bell and Whisker Accessibility Statement

**Draft, not published.** Prepared December 31, 2026 for review by Topher Frederick and the Ventura College accessibility office. Automated NVDA runs cover the core flows. A review by an experienced assistive-technology user has not been done. Those items are marked **pending manual verification at Gate 2**.

| | |
|---|---|
| Product | Bell and Whisker, a free, open-source, browser-only statistics app for Introduction to Statistics, Ventura College |
| App version | 0.1.0, after the Sprint 2A merge to `main` |
| UI version | ui-v1 |
| Statement date | December 31, 2026 [TBD: publication date] |
| Statement version | Draft 0.2 |

## Our commitment

Bell and Whisker is built so that every student in Introduction to Statistics can use it, including students who use a keyboard only, a screen reader, screen magnification, high-contrast settings, or a phone. Accessibility is a requirement for this app, not an optional feature. This draft describes what the current app does and which checks are still open.

## Standards we target

Bell and Whisker is designed and tested to meet **WCAG 2.1 Level AA**. That standard is the technical benchmark in these laws and rules:

- **Federal**
  - **ADA Title II**, including the U.S. Department of Justice's April 2024 rule, which requires public colleges to make web content and mobile apps conform to WCAG 2.1 AA.
  - **Section 504 of the Rehabilitation Act**, which bars disability discrimination in programs that receive federal funds.
  - **Section 508 of the Rehabilitation Act**, including its incorporation of WCAG 2.0 AA and its functional performance criteria.
- **California**
  - **Government Code section 11135**, which applies federal disability-rights standards to state-funded programs.
  - **Government Code section 7405**, which requires state entities' websites to meet WCAG 2.0 AA or a later version.
  - **AB 434**, which requires state agency websites to be certified for accessibility.

An Accessibility Conformance Report in the VPAT 2.5 format is drafted in `docs/vpat-2.5-acr.md`. Before students are required to use the app, the plan is to submit the app and that report to Ventura College's accessibility office for review. [TBD: accessibility office review and outcome]

## Supported browsers and assistive technology

Bell and Whisker runs in a current web browser. Nothing needs to be installed, and no account is needed.

| Platform | Browser | Status |
|---|---|---|
| Windows | Chrome, Edge, Firefox | Automated checks run in Chromium only. Other browsers are pending manual verification at Gate 2. |
| macOS | Safari, Chrome | Pending manual verification at Gate 2. |
| ChromeOS (Chromebook) | Chrome | Pending manual verification at Gate 2. |
| iPhone and iPad | Safari | Pending manual verification at Gate 2. |
| Android | Chrome | Pending manual verification at Gate 2. |

| Assistive technology | Platform | Status |
|---|---|---|
| NVDA (latest) | Windows, with Chrome and Firefox | Automated NVDA runs cover the core flows. A review by an experienced assistive-technology user is pending at Gate 2. |
| VoiceOver | macOS, with Safari | Pending manual verification at Gate 2. |
| VoiceOver | iOS and iPadOS, with Safari | Pending manual verification at Gate 2. |
| ChromeVox | ChromeOS | Pending manual verification at Gate 2. |
| Keyboard only | Chromium | Automated tests cover the grid, menus, skip link, and dialog Escape. A full manual keyboard pass is pending at Gate 2. |
| Windows Contrast themes (forced colors) | Windows | Stylesheet rules exist. Manual check pending at Gate 2. |
| Browser zoom to 400% and text resizing | Desktop browsers | Automated 320 px and 640 px checks exist. Manual zoom check pending at Gate 2. |

## Accessibility features

These features are in the current code. "In the code" does not mean they have been tested with a screen reader.

- **Keyboard operation.** Menus, dialogs, grid cells, and buttons are built to work with Tab, Shift+Tab, the arrow keys, Enter, and Escape. A "Skip to main content" link is the first control keyboard focus reaches. The data grid moves with the arrow keys, Tab, Home, and End. Enter or F2 edits a cell. Escape cancels an edit. To leave the grid, press Escape, then Tab. Menus open with ArrowDown, move with the arrow keys, Home, and End, and close with Escape, returning focus to the menu button. Dialogs use a modal dialog, move focus in, keep Tab inside, close on Escape, and return focus to the control that opened them. Automated tests cover these behaviors in Chromium.
- **Visible focus.** Focused controls show a 3 px outline. Contrast of that outline on every background is pending manual verification at Gate 2.
- **Screen reader support.** The page uses landmarks, one main heading, and labeled controls. The data grid is an ARIA grid with row and column headers and row and column counts. Status messages use a polite live region. Errors use alert messages. Result tables have captions and column headers. Hypothesis symbols have spoken labels. Automated NVDA runs cover the core flows. A review by an experienced assistive-technology user, plus VoiceOver and ChromeVox checks, is pending at Gate 2.
- **Text descriptions and data tables for graphs.** Each graph is an SVG image with a title and a description, a Copy alt text button, and a companion data table. This covers the histogram, boxplot, dotplot, bar chart, pie chart, scatterplot, grouped charts, QQ plot, time plot, and probability curves. Whether every description gives the key values a student needs is pending manual verification at Gate 2.
- **Not relying on color alone.** Pie slices and legend swatches use distinct patterns. Other multi-series graphs use labels or separate panels. A color-blindness review is pending at Gate 2.
- **Color contrast.** Text is designed for at least 4.5:1 contrast. axe checks contrast on the tested screens. SVG text and marks still need a manual measurement at Gate 2.
- **Reflow and zoom.** The layout is designed to work at 320 CSS px wide. On narrow screens, the data, analysis, and results areas become tabs. The data grid scrolls inside its own labeled area. Automated tests check 320 px and a 640 px zoom equivalent.
- **Forced colors and reduced motion.** The stylesheet includes rules for forced colors and reduced motion. Manual check pending at Gate 2.
- **Classroom display.** The app uses one normal view. Automated checks measure chart and text size and contrast at 1024×768 and 1366×768 in the Office and Club themes. A manual check from the back of a classroom is pending at Gate 2.
- **Touch targets.** Buttons and fields are at least 44 px tall. The grid has a comfortable-row setting that makes cell editors 44 px tall and turns on automatically for touch. Compact rows remain available.
- **Embedded use.** The app can run in an iframe. If the host blocks downloads, save and export show a message and the file text. If browser storage is unavailable, the app still loads. Local iframe tests cover load, `?dataset=` links, keyboard entry and exit, blocked downloads, blocked storage, and axe. A real Canvas or MyOpenMath check is still needed.
- **Privacy.** The app has no accounts, cookies, analytics, or third-party services. Student data stays in the browser.

## Known limitations

- Automated NVDA runs have covered the core flows. A review by an experienced assistive-technology user has not been done. VoiceOver and ChromeVox checks are also pending at Gate 2.
- Manual checks of 200% text zoom, 400% browser zoom, forced colors, and color-blindness filters have not been recorded. Pending manual verification at Gate 2.
- The 13 course simulations are separate pages with their own controls. Automated axe, keyboard, and 320 px checks cover the back link and page reflow. A full simulation workflow with a screen reader is pending at Gate 2.
- When the app is embedded and the host blocks downloads, students must copy the file text or open the app in a new tab.
- Contact details, response time, and college accommodation wording are not yet approved.

## How we test

1. **Automated checks on every change.** Every pull request runs axe-core through Playwright, using the WCAG 2.0 and 2.1 Level A and AA rules. The build fails if axe reports any violation. The checks cover the empty workspace, each open menu, a loaded course data set and graphs, procedure dialogs, help pages, inference results, probability calculators, the survey screens, classroom display sizes, the simulations hub and each simulation page, a 320 px screen, and the embedded harness view. Other automated tests check keyboard use of the grid and menus, dialog focus, the skip link, reflow, and graph titles, descriptions, and data tables. Automated tools find only some accessibility problems.
2. **Manual keyboard and visual checks.** These cover a full lab workflow using only the keyboard, focus visibility, 200% text zoom, 400% browser zoom, forced colors, and color-blindness simulations. Pending manual verification at Gate 2.
3. **Screen reader testing.** Automated NVDA runs cover the core flows on Windows with Chrome. The remaining human check is a review by an experienced assistive-technology user, using `docs/screen-reader-tester-script.md`. VoiceOver and ChromeVox checks are pending at Gate 2.
4. **Institutional review.** The app and the conformance report go to Ventura College's accessibility office before students are required to use the app. [TBD: review date and outcome]

## Reporting an accessibility barrier

If you have trouble using any part of Bell and Whisker, please tell us. Include:

- the page or link you were using, including the data set name if there was one,
- what you were trying to do,
- what happened,
- your browser, device, and any assistive technology you use.

**Contact:** [TBD: contact]

**Response time:** [TBD: response time]

**Alternative access and accommodations:** Ventura College students who need an accommodation or an alternative way to complete an assignment can contact the instructor or Ventura College's disability services office. [TBD: DSPS/EAC wording]

## Technical details and disclaimer

- This draft was prepared on December 31, 2026, from the app on `main` after Sprint 2A and the Pages preview, plus the Sprint 2B embed checks. Automated axe results in Chromium showed zero violations on the screens listed above. That is not a conformance claim.
- Bell and Whisker is an independent open-source educational tool. It is not affiliated with or endorsed by Pearson.
