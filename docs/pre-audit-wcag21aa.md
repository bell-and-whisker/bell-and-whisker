# WCAG 2.1 AA pre-audit

**Draft for the Ventura College accessibility office.** This is not a conformance claim. It walks every WCAG 2.1 Level A and Level AA success criterion for Bell and Whisker at `main` after the screen-reader review docs. Automated evidence is a test name. Human review by an experienced assistive-technology user is still pending.

Status words: **Supports**, **Partially supports**, **Does not support**, **Not applicable**.

## Checks this pre-audit relies on

| Topic | Evidence |
|---|---|
| axe, zero violations | `tests/e2e/a11y.spec.ts`, `tests/e2e/a11y-deep.spec.ts` |
| Reflow at 320 px | `tests/e2e/reflow.spec.ts`, `tests/e2e/a11y.spec.ts` |
| 400% zoom | `tests/e2e/a11y-deep.spec.ts`, reflow, zoom, and text spacing |
| Text spacing | `tests/e2e/a11y-deep.spec.ts`, reflow, zoom, and text spacing |
| Keyboard menus and dialogs | `tests/e2e/a11y-deep.spec.ts`, keyboard walkthrough of every menu |
| Reduced motion | `tests/e2e/a11y-deep.spec.ts`, contrast, presentation mode, forced colors, and reduced motion |
| Orientation | `tests/e2e/a11y-deep.spec.ts`, portrait and landscape keep the workspace usable |
| Virtual screen reader | `tests/e2e/screen-reader-virtual.spec.ts` |
| NVDA phrases | Screen readers workflow, 7 of 7 flows |

## Perceivable

| Criterion | Status | Evidence | Gap |
|---|---|---|---|
| 1.1.1 Non-text Content | Partially supports | `tests/e2e/a11y-deep.spec.ts` checks graph titles, descriptions, and data tables. | An experienced listener still needs to judge whether each description gives the key values. |
| 1.2.1 Audio-only and Video-only | Not applicable | No audio or video. | None. |
| 1.2.2 Captions (Prerecorded) | Not applicable | No synchronized media. | None. |
| 1.2.3 Audio Description or Media Alternative | Not applicable | No prerecorded video. | None. |
| 1.2.4 Captions (Live) | Not applicable | No live audio. | None. |
| 1.2.5 Audio Description (Prerecorded) | Not applicable | No prerecorded video. | None. |
| 1.3.1 Info and Relationships | Partially supports | Virtual screen-reader tests and the NVDA workflow check grid names, menus, and dialogs. | VoiceOver and a human wording review are pending. |
| 1.3.2 Meaningful Sequence | Partially supports | Layout order is the reading order in the automated keyboard walk. | A manual reading-order pass is pending. |
| 1.3.3 Sensory Characteristics | Partially supports | Controls use text labels. | A manual review of every help string is pending. |
| 1.3.4 Orientation | Supports | `portrait and landscape keep the workspace usable` checks 390×844 and 844×390. The stylesheet does not lock orientation. | A real phone check is still useful. |
| 1.3.5 Identify Input Purpose | Not applicable | Fields are data and analysis settings, not personal autocomplete fields. | Instructor-written survey questions are outside the app chrome. |
| 1.4.1 Use of Color | Partially supports | Pie slices use patterns. `tests/e2e/phase1-regressions.spec.ts`. | Color-blindness filter review is pending. |
| 1.4.2 Audio Control | Not applicable | The app plays no audio. | None. |
| 1.4.3 Contrast (Minimum) | Partially supports | axe contrast checks, plus heading and menu contrast in `a11y-deep.spec.ts`. | SVG text contrast still needs a manual measurement. |
| 1.4.4 Resize Text | Partially supports | 200% and 400% CSS zoom keep the Describe menu usable. | Text-only browser zoom has not been recorded by hand. |
| 1.4.5 Images of Text | Supports | Graphs use SVG text. No raster images of text. | None. |
| 1.4.10 Reflow | Partially supports | 320 px checks in `reflow.spec.ts` and `a11y.spec.ts`. The grid scrolls inside its own region. | CSS `zoom: 4` on a wide window keeps the Describe menu usable, but it does not reflow the way a 320 px viewport does. A manual clipping review is pending. |
| 1.4.11 Non-text Contrast | Partially supports | Focus outline check in `a11y-deep.spec.ts`. Forced-colors rules exist in `src/styles.css`. | Manual measurement of every graph mark is pending. |
| 1.4.12 Text Spacing | Partially supports | The text-spacing check applies the WCAG spacing values and requires no page overflow. | Clipped labels still need a manual look. |
| 1.4.13 Content on Hover or Focus | Supports | Hovering Describe does not open the menu. `a11y-deep.spec.ts`. | None known. |

## Operable

| Criterion | Status | Evidence | Gap |
|---|---|---|---|
| 2.1.1 Keyboard | Partially supports | Every top menu opens from the keyboard. The walkthrough opens the first item of each menu and closes a dialog with Escape. Grid editing is in `a11y-deep.spec.ts`. | A screen-reader keyboard pass is pending. |
| 2.1.2 No Keyboard Trap | Partially supports | Tab leaves the grid. Dialogs trap Tab and close on Escape. | Other browsers are pending. |
| 2.1.4 Character Key Shortcuts | Supports | No single-character shortcuts. | None. |
| 2.2.1 Timing Adjustable | Supports | No time limit. | None. |
| 2.2.2 Pause, Stop, Hide | Supports | Reduced-motion checks pause each animated simulation in the tested set. | The other simulation pages still need the same manual look. Those pages are course simulations and were not changed here. |
| 2.3.1 Three Flashes | Partially supports | No flashing content was found in the automated review. | Simulation animations need a manual flash check. |
| 2.4.1 Bypass Blocks | Supports | Skip link is the first Tab stop. `tests/e2e/keyboard.spec.ts`. | None. |
| 2.4.2 Page Titled | Supports | The tab title is Bell and Whisker on an empty workspace, includes the data set name after a data set opens, and includes the procedure after a result. Clearing or replacing the data resets the title. `tests/e2e/page-title.spec.ts`. Simulation pages keep their own titles. | None known. |
| 2.4.3 Focus Order | Partially supports | Menu, dialog, and results-heading focus are covered by automated tests. | A screen-reader focus-order pass is pending. |
| 2.4.4 Link Purpose | Partially supports | Simulation and help links use visible text. | A manual review of every link is pending. |
| 2.4.5 Multiple Ways | Not applicable | One workspace. Help opens from the menus. | None. |
| 2.4.6 Headings and Labels | Partially supports | Headings and labels are present on the tested screens. | Manual review is pending. |
| 2.4.7 Focus Visible | Partially supports | Describe button outline is at least 2 px. | A manual check of every control is pending. |
| 2.5.1 Pointer Gestures | Not applicable | Single click, tap, or key. | None. |
| 2.5.2 Pointer Cancellation | Supports | Native buttons activate on click. | None. |
| 2.5.3 Label in Name | Partially supports | Visible labels match tested control names. | Manual comparison is pending. |
| 2.5.4 Motion Actuation | Not applicable | No device-motion controls. | None. |

## Understandable

| Criterion | Status | Evidence | Gap |
|---|---|---|---|
| 3.1.1 Language of Page | Supports | `index.html` and simulation pages set `lang="en"`. | None. |
| 3.1.2 Language of Parts | Supports | The interface is English. | None. |
| 3.2.1 On Focus | Partially supports | Focus does not open a dialog in the automated walk. | Manual confirmation is pending. |
| 3.2.2 On Input | Partially supports | Procedure selects do not compute until Compute. | Manual confirmation is pending. |
| 3.2.3 Consistent Navigation | Supports | The same menus appear on every view. | None. |
| 3.2.4 Consistent Identification | Partially supports | Menu labels follow `docs/menu-paths.md`. | Manual consistency review is pending. |
| 3.3.1 Error Identification | Partially supports | Errors use text and `role="alert"`. Survey errors name the missing field. | Screen-reader review of every error is pending. |
| 3.3.2 Labels or Instructions | Partially supports | Inputs have labels. | Manual review of every dialog instruction is pending. |
| 3.3.3 Error Suggestion | Partially supports | Import, procedure, and calculator errors say what to correct. | Full message review is pending. |
| 3.3.4 Error Prevention | Partially supports | No legal or financial transactions. | Whether replacing a data set needs a confirmation is still a decision. |

## Robust

| Criterion | Status | Evidence | Gap |
|---|---|---|---|
| 4.1.1 Parsing | Partially supports | The app is built from React components. | A full HTML validation pass is pending. WCAG 2.2 treats this criterion as always satisfied; this pre-audit uses WCAG 2.1. |
| 4.1.2 Name, Role, Value | Partially supports | Menus, grid, and dialogs expose names and roles. NVDA checks the focused cell and dialog. | VoiceOver confirmation is pending. |
| 4.1.3 Status Messages | Partially supports | Status uses a polite live region. Virtual screen-reader tests cover load, summary, calculator, inference, pause, and the survey error. | Human review of announcement length is pending. |

## Small gaps fixed in this pre-audit

- Orientation now has an automated portrait and landscape check.
- The keyboard walkthrough now opens the first item of every top menu and closes a dialog with Escape when that item opens one.

## Bigger gaps, not fixed here

- Experienced screen-reader review, using `docs/screen-reader-tester-script.md`.
- iPhone VoiceOver smoke test, optional, and ChromeVox when a Chromebook is available.
- Manual contrast measurement of SVG text and graph marks.
- Whether replacing a data set should ask for confirmation.
- Course simulation pages were left unchanged. A full screen-reader pass of those pages is still open.
- CSS zoom to 400% does not trigger the 320 px reflow layout. The 320 px viewport check is the reflow evidence. Making CSS zoom reflow the same way is a larger layout change.
