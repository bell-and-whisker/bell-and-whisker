# Bell and Whisker Accessibility Conformance Report (VPAT® 2.5, WCAG and Revised Section 508 Edition)

**Draft, not published.** Prepared January 1, 2027. This draft records what the current app and the automated checks show. It is not a conformance claim. Automated NVDA runs check spoken phrases for the core flows. A review by an experienced assistive-technology user is still pending. An optional iPhone VoiceOver smoke test can check that controls are reachable and that a result is spoken; iOS VoiceOver cannot be automated in CI, and the macOS VoiceOver jobs did not produce a transcript. ChromeVox is pending a borrowed Chromebook. Rows that depend on that human review stay **Partially Supports**.

VPAT® is a registered service mark of the Information Technology Industry Council (ITI). Before publishing, compare this draft with the official ITI VPAT 2.5 template. [TBD: template check]

## Product information

| | |
|---|---|
| Name of product / version | Bell and Whisker, version 0.1.0; UI version ui-v1 |
| Report date | Draft prepared December 31, 2026. [TBD: evaluation date] |
| Product description | Free, open-source, browser-only statistics web app for Introduction to Statistics (STAT C1000) at Ventura College. Static site. No accounts, no application server, and no telemetry. |
| Contact information | [TBD: contact] |
| Notes | The app includes the data grid, course procedures, graphs, inference, probability calculators, the simulations hub, saving, the in-app survey, and offline support. |
| Evaluation methods used | See below |

## Evaluation methods used

- **Automated:** axe-core through Playwright, tags `wcag2a`, `wcag2aa`, `wcag21a`, and `wcag21aa`, in Chromium, on every pull request. The gate requires zero violations. The Sprint 2A and Pages checks, and the local Sprint 2B embed checks, reported zero axe violations on the tested screens.
- **Automated keyboard, reflow, graph, and embed checks:** `tests/e2e/keyboard.spec.ts`, `tests/e2e/reflow.spec.ts`, `tests/e2e/graphs.spec.ts`, `tests/e2e/phase1-regressions.spec.ts`, `tests/e2e/simulations.spec.ts`, `tests/e2e/embed.spec.ts`, and `tests/e2e/a11y-deep.spec.ts`. The deep check covers every menu, dialog Escape and focus return, grid editing and range selection, survey tools, calculators, the simulation hub, focus-indicator contrast, sticky grid headers, accessibility-tree names, 320 px reflow, 200% and 400% zoom with a menu still usable, text spacing, classroom display contrast, forced-colors graph marks and focus rings, reduced motion and Pause/Resume on every animated simulation, text alternatives and data tables for the histogram, boxplot, dotplot, bar, pie, scatter, regression line, QQ plot, time plot, stem-and-leaf, probability plots, and simulation plots, alt text that updates when bin width or calculator inputs change, error text with a correction, status messages, hover that does not open menus, and 24 px target size.
- **Automated spoken-phrase checks on every pull request:** `tests/e2e/screen-reader-virtual.spec.ts` uses `@guidepup/virtual-screen-reader` to open `?dataset=weekday-sleep-hours`, move through the grid, open each top menu and the Summary Measures dialog, run summary measures and the histogram, run the binomial calculator, run a One Mean test, pause and resume a simulation, and check survey builder labels and errors. The checks assert phrases, not exact verbosity.
- **Automated NVDA runs:** `.github/workflows/screen-reader.yml` runs NVDA on Windows with Chrome, on demand, nightly, and on pull requests labeled `sr-check`. Each flow writes a Markdown transcript artifact. The same job then runs the 7 flows again in Spanish mode. These runs assert key phrases. They do not replace a human judgment of naturalness. Spanish NVDA coverage is new and has not yet completed a labeled run.
- **Spanish mode checks:** axe, keyboard, conditions, and reflow tests run in English and Spanish. Reflow checks look for clipped or overlapping labels at 320 px and at a 200% zoom equivalent. The tester script includes a short Spanish pass.
- **VoiceOver:** macOS VoiceOver jobs remain in the workflow for `workflow_dispatch` only, with `continue-on-error`. They are not nightly and they do not gate CI. The last `macos-latest` retry never received a runner, so no VoiceOver transcript was produced. An earlier Intel runner started, but VoiceOver could not mount its preferences. iPhone VoiceOver cannot be automated in CI. An optional iPhone VoiceOver smoke test is described in `docs/manual-at-checklist.md`. Wording and clarity are part of the experienced screen-reader review.
- **Human follow-up:** `docs/manual-at-checklist.md` asks for a review by an experienced screen-reader user, such as a DSPS alternate-media or assistive-technology specialist at Ventura College, or a student who uses a screen reader daily. The tester script is `docs/screen-reader-tester-script.md`. An iPhone VoiceOver smoke test is optional. ChromeVox stays pending until a Chromebook is borrowed. The experienced reviewer judges whether the tasks can be finished and whether the wording is clear.
- **Institutional review:** Ventura College accessibility office. [TBD: review outcome]

## Applicable standards / guidelines

| Standard / guideline | Included in report |
|---|---|
| Web Content Accessibility Guidelines 2.0 | Level A: Yes; Level AA: Yes; Level AAA: No |
| Web Content Accessibility Guidelines 2.1 | Level A: Yes; Level AA: Yes; Level AAA: No |
| Revised Section 508 standards | Yes |
| EN 301 549 | No. Optional, and not evaluated in this draft. |

## Terms

- **Supports:** The functionality of the product has at least one method that meets the criterion without known defects or meets with equivalent facilitation.
- **Partially Supports:** Some functionality of the product does not meet the criterion.
- **Does Not Support:** The majority of product functionality does not meet the criterion.
- **Not Applicable:** The criterion is not relevant to the product.

## WCAG 2.1 Report

### Table 1: Success Criteria, Level A

| Criteria | Conformance Level | Remarks and Explanations |
|---|---|---|
| 1.1.1 Non-text Content | Partially Supports | Graphs are SVG images with a title, a description, and a companion data table. Automated checks cover the histogram, boxplot, dotplot, bar, pie, scatter, regression line, QQ plot, time plot, stem-and-leaf text, normal/t/chi-square/F/binomial plots, and simulation plots. Histogram alt text updates when the bin width changes, and probability-plot alt text updates when the cutoff changes. Whether each description gives the key values a listener needs is pending manual verification at Gate 2. |
| 1.2.1 Audio-only and Video-only (Prerecorded) | Not Applicable | The app and the bundled simulation pages have no audio or video elements. |
| 1.2.2 Captions (Prerecorded) | Not Applicable | No synchronized media. |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | Not Applicable | No prerecorded video. |
| 1.3.1 Info and Relationships | Partially Supports | Landmarks, labels, table headers, and the ARIA grid are in the code. Each grid cell is named with the column, row, column position, and value. Automated virtual screen-reader checks and the NVDA workflow confirm those phrases. VoiceOver confirmation is pending the iPhone check. A human review of whether the wording is natural is still pending. |
| 1.3.2 Meaningful Sequence | Partially Supports | The desktop layout and the narrow-screen tabs follow the visual order. A manual reading-order check is pending at Gate 2. |
| 1.3.3 Sensory Characteristics | Partially Supports | Instructions use text labels. A manual review of every help string is pending at Gate 2. |
| 1.4.1 Use of Color | Partially Supports | Pie slices and legend swatches use patterns. Other graphs use labels or separate panels. Color-blindness filter checks are pending at Gate 2. |
| 1.4.2 Audio Control | Not Applicable | The app plays no audio. |
| 2.1.1 Keyboard | Partially Supports | Automated Chromium tests open every menu, edit grid cells, select a range with Shift+Arrow, add rows and columns, and reach the survey tools, calculators, and simulation hub. A screen-reader keyboard pass is pending at Gate 2. |
| 2.1.2 No Keyboard Trap | Partially Supports | Tab leaves the grid. Modal dialogs keep Tab inside, close on Escape, and return focus to the menu button. Manual confirmation across browsers is pending at Gate 2. |
| 2.1.4 Character Key Shortcuts | Supports | No single-character shortcuts. Grid keys act only when the grid has focus. |
| 2.2.1 Timing Adjustable | Supports | The app sets no time limit. The update notice waits for the student to choose Reload. |
| 2.2.2 Pause, Stop, Hide | Supports | The app and simulation stylesheets honor reduced motion. Automated checks open each animated simulation with reduced motion on, confirm Pause, and confirm that Pause changes to Resume. |
| 2.3.1 Three Flashes or Below Threshold | Partially Supports | No flashing content was found in the automated review. A manual review of the simulation animations is pending at Gate 2. |
| 2.4.1 Bypass Blocks | Supports | A skip link is the first Tab stop. Automated keyboard tests check it. |
| 2.4.2 Page Titled | Partially Supports | The app title is "Bell and Whisker". The title does not change when a data set opens. Simulation pages have their own titles. |
| 2.4.3 Focus Order | Partially Supports | Automated tests walk every menu and check dialog focus entry, Escape, and focus return. Focused grid cells scroll clear of the sticky header. A screen-reader focus-order pass is pending at Gate 2. |
| 2.4.4 Link Purpose (In Context) | Partially Supports | Visible link text is used for simulations, help, and the embed fallback. A manual review of every link is pending at Gate 2. |
| 2.5.1 Pointer Gestures | Not Applicable | Actions use a single click, tap, or key. |
| 2.5.2 Pointer Cancellation | Supports | Controls use native buttons and inputs, which activate on the click or up event. |
| 2.5.3 Label in Name | Partially Supports | Visible labels match the control text in the tested screens. A manual comparison is pending at Gate 2. |
| 2.5.4 Motion Actuation | Not Applicable | The app does not use device motion. |
| 3.1.1 Language of Page | Supports | `index.html` and the simulation pages set `lang="en"`. Spanish mode sets the app page to `lang="es"`. Simulation pages stay in English and keep `lang="en"`. |
| 3.2.1 On Focus | Partially Supports | Focusing a control does not open a dialog. Manual confirmation is pending at Gate 2. |
| 3.2.2 On Input | Partially Supports | Changing a select does not submit a procedure until Compute. Manual confirmation is pending at Gate 2. |
| 3.3.1 Error Identification | Partially Supports | Dialog and calculator errors use text, and dialog errors use `role="alert"`. Zero variance, n under 2, p0 of 0 or 1, and a standard deviation of 0 produce a sentence that says what to fix. Screen-reader announcement is pending at Gate 2. |
| 3.3.2 Labels or Instructions | Partially Supports | Inputs have labels, including the known-σ fields and the simulation seed field. Manual review of every dialog instruction is pending at Gate 2. |
| 4.1.1 Parsing | Partially Supports | The app is built from React components. A full HTML validation pass is pending at Gate 2. WCAG 2.2 treats this criterion as always satisfied; this report uses WCAG 2.1. |
| 4.1.2 Name, Role, Value | Partially Supports | Menus, the grid, and dialogs expose names and roles. The grid sets `role="grid"`, `aria-rowcount`, `aria-colcount`, `aria-multiselectable`, and `aria-selected`. Automated NVDA runs check that the focused cell, menus, and dialog are spoken. VoiceOver confirmation is pending the iPhone check. Human review of verbosity is still pending. |

### Table 2: Success Criteria, Level AA

| Criteria | Conformance Level | Remarks and Explanations |
|---|---|---|
| 1.2.4 Captions (Live) | Not Applicable | No live audio. |
| 1.2.5 Audio Description (Prerecorded) | Not Applicable | No prerecorded video. |
| 1.3.4 Orientation | Supports | The stylesheet does not lock orientation. |
| 1.3.5 Identify Input Purpose | Not Applicable | Inputs are data values and analysis settings, not personal autocomplete fields. The survey builder can ask course questions; those questions are written by the instructor. |
| 1.4.3 Contrast (Minimum) | Partially Supports | axe contrast checks passed. Automated checks also measure heading and menu-button contrast in the default view, and chart and text contrast at 1024×768 and 1366×768 in both themes. SVG text still needs a manual measurement at Gate 2. |
| 1.4.4 Resize Text | Partially Supports | Automated checks cover a 640 px layout, 200% CSS zoom, and 400% CSS zoom, and confirm the Describe menu still opens at 400%. Manual text-only zoom is pending at Gate 2. |
| 1.4.5 Images of Text | Supports | Graphs use SVG text. The app does not use raster images of text. |
| 1.4.10 Reflow | Partially Supports | Automated tests check 320 px, the 400% zoom equivalent, with no page-level horizontal overflow. The same 320 px and 200% zoom checks also run in Spanish, and they fail if a visible label is clipped or overlaps another control. The data grid scrolls inside its own region. Manual clipping review is pending at Gate 2. |
| 1.4.11 Non-text Contrast | Partially Supports | The focus outline is at least 3:1 against the page backgrounds used in the automated check. Grid lines and control borders use `#5B6B73`. Forced-colors mode keeps the focused grid cell, the Describe focus ring, and histogram marks visible. Manual measurement of every graph mark is pending at Gate 2. |
| 1.4.12 Text Spacing | Partially Supports | An automated check applies the WCAG text-spacing values and confirms the menus and grid stay available with no page-level overflow. Manual review of clipped labels is pending at Gate 2. |
| 1.4.13 Content on Hover or Focus | Supports | An automated check hovers the Describe button and confirms the menu does not open. No control relies on a title attribute as its only name. |
| 2.4.5 Multiple Ways | Not Applicable | The app is one workspace. Help opens from the menus. Separate documentation pages are not part of the student app. |
| 2.4.6 Headings and Labels | Partially Supports | Headings and labels are present. Manual review is pending at Gate 2. |
| 2.4.7 Focus Visible | Partially Supports | A 3 px focus outline is defined, and an automated check confirms the Describe button shows a visible outline at least 2 px wide. Forced-colors mode uses the Highlight outline. A manual check on every control is pending at Gate 2. |
| 3.1.2 Language of Parts | Partially Supports | Spanish mode sets `lang="es"` on the page. Dataset names, column names, and any UI string that is still English are marked `lang="en"`. An automated check fails if a catalogued English UI string appears in Spanish mode without that mark. The Spanish strings have not yet been reviewed by a person, and the review banner says so. |
| 3.2.3 Consistent Navigation | Supports | The same menus appear on every view. Narrow screens add tabs for the same areas. |
| 3.2.4 Consistent Identification | Partially Supports | Menu labels follow `docs/menu-paths.md`. A manual consistency review is pending at Gate 2. |
| 3.3.3 Error Suggestion | Partially Supports | Import, procedure, and calculator errors say what to correct, including zero variance, too few values, and invalid probability inputs. A full message review with a screen reader is pending at Gate 2. |
| 3.3.4 Error Prevention (Legal, Financial, Data) | Partially Supports | The app handles no legal or financial transactions. Replacing a data set is immediate. Whether that needs a confirmation is pending review at Gate 2. |
| 4.1.3 Status Messages | Partially Supports | Status text is in a polite live region with `role="status"`. Probability results update only after Compute. The One Mean result announcement includes the decision sentence. Automated spoken-phrase checks cover the dataset load, summary, calculator, inference, simulation Pause and Resume, and survey error. Human review of whether those announcements are too long is still pending. |

### Table 3: Success Criteria, Level AAA

Not evaluated. Level AAA is outside the target standards.

## Revised Section 508 Report

### Chapter 3: Functional Performance Criteria

| Criteria | Conformance Level | Remarks and Explanations |
|---|---|---|
| 302.1 Without Vision | Partially Supports | Automated NVDA runs cover the core flows and save transcripts. A review by an experienced assistive-technology user is still pending. An optional iPhone VoiceOver smoke test can check reachability and whether a result is spoken. ChromeVox is pending a borrowed Chromebook. |
| 302.2 With Limited Vision | Partially Supports | Reflow and zoom checks are partly automated. Manual zoom and contrast checks are pending at Gate 2. |
| 302.3 Without Perception of Color | Partially Supports | Pie patterns are present. Color-blindness checks are pending at Gate 2. |
| 302.4 Without Hearing | Not Applicable | No audio content. |
| 302.5 With Limited Hearing | Not Applicable | No audio content. |
| 302.6 Without Speech | Not Applicable | No speech input. |
| 302.7 With Limited Manipulation | Partially Supports | Keyboard operation is implemented. Manual check pending at Gate 2. |
| 302.8 With Limited Reach and Strength | Partially Supports | The app runs in a browser on standard devices. Manual check pending at Gate 2. |
| 302.9 With Limited Language, Cognitive, and Learning Abilities | Partially Supports | Labels and result sentences are written in course language. Manual review pending at Gate 2. |

### Chapter 4: Hardware

Not applicable. Bell and Whisker is web software and includes no hardware.

### Chapter 5: Software

For this web app, Chapter 5 rows point to the matching WCAG rows. The accessibility office may ask for a different mapping. [TBD: confirm with the accessibility office]

| Criteria | Conformance Level | Remarks and Explanations |
|---|---|---|
| 502.2.1 through 502.4, 503.2, 503.3 | Not Applicable | Web content. See the matching WCAG rows. |
| 503.4.1 Caption Controls | Not Applicable | No media player. |
| 503.4.2 Audio Description Controls | Not Applicable | No media player. |
| 504.2 Content Creation or Editing | Partially Supports | Students can edit data and copy graph alt text, and export CSV and project files. The current app does not export chart image files. |
| 504.2.1 Preservation of Information Provided for Accessibility | Partially Supports | Exported CSV and project files keep the table values. They do not carry graph descriptions, because graph image export is not in the current app. |
| 504.2.2 PDF Export | Not Applicable | The app does not export PDF. |
| 504.3 Prompts | Partially Supports | The graph view offers a Copy alt text button. The app does not require the student to edit the description before leaving the page. |
| 504.4 Templates | Not Applicable | No content templates. |

### Chapter 6: Support Documentation and Services

| Criteria | Conformance Level | Remarks and Explanations |
|---|---|---|
| 602.2 Accessibility and Compatibility Features | Partially Supports | This draft statement describes the features. It is not published. |
| 602.3 Electronic Support Documentation | Partially Supports | Help pages exist in the app and passed the automated axe checks. The statement and this report are drafts. |
| 602.4 Alternate Formats for Non-Electronic Support Documentation | Not Applicable | No non-electronic support documentation is planned. |
| 603.2 Information on Accessibility and Compatibility Features | Partially Supports | [TBD: contact] |
| 603.3 Accommodation of Communication Needs | Partially Supports | [TBD: DSPS/EAC wording] |

## Legal disclaimer

[TBD: disclaimer wording approved by Topher Frederick.] Bell and Whisker is an independent open-source educational tool, not affiliated with or endorsed by Pearson or StatCrunch.
