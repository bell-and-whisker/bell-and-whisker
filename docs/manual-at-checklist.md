# Human screen-reader follow-up

About 11 minutes. Automated checks already cover names, labels, keyboard access, and the phrases NVDA speaks. This follow-up is for naturalness, verbosity, and anything a STAT C1000 student would find confusing.

Do this after the pull-request checks pass. VoiceOver on iPhone and ChromeVox on a Chromebook stay manual.

## NVDA transcripts (3 minutes)

1. Open the repository on GitHub and go to **Actions**.
2. Open the **Screen readers** workflow.
3. Open the latest NVDA run on `main`, or the latest run of a pull request labeled `sr-check`.
4. Under **Artifacts**, download `nvda-chrome-transcripts`.
5. Unzip it and open the `.md` files. Each file is the spoken-phrase log for one flow.

Skim these files, or run the same flow live with NVDA and Chrome:

1. `dataset-and-grid.md` — opening `?dataset=weekday-sleep-hours` and moving through the grid.
2. `describe-summary-histogram.md` — the summary announcement and the histogram description.
3. `probability-calculator.md` — the binomial result, spoken after Compute.
4. `inference-decision.md` — the One Mean decision sentence.
5. `simulation-pause-resume.md` and `survey-builder.md` — Pause and Resume, then the empty-title error.

Judge only whether the sentence sounds natural, whether anything repeats too often, and whether a student would know what to do next. Missing labels are already covered by the automated checks.

Known NVDA and Chrome quirk: after Summary Measures or One Mean closes, NVDA may first say “Bell and Whisker, document” and “Skip to main content”, then read the results heading, the status, and, for One Mean, the decision sentence. Focus does land on the results heading. This lead-in is NVDA re-announcing the document after the dialog closes. It is verbose, and it does not by itself fail WCAG. The automated NVDA checks require the heading, the status, and the decision sentence, and they do not fail on that preamble.

## NVDA dialog-close lead-in (1 minute)

With NVDA and Chrome, run Describe > Summary Measures and Inference > One Mean.

1. After Compute, does NVDA read the results heading and the status?
2. For One Mean, does NVDA read the decision sentence with H-naught?
3. Does the “Bell and Whisker, document … Skip to main content” lead-in bother you, or would it bother a student?

## iPhone VoiceOver (5 minutes)

Topher's VoiceOver check is on iPhone. iOS VoiceOver cannot be automated in this CI. macOS VoiceOver also did not produce a transcript: GitHub could not assign a `macos-latest` runner, and an earlier Intel runner could not start VoiceOver. The macOS VoiceOver jobs stay in the workflow for a manual **Run workflow** try. They do not run nightly, and they do not gate CI.

On an iPhone, with VoiceOver on and Safari:

1. Open the app and swipe to the main heading and the menus.
2. Open `?dataset=weekday-sleep-hours`. Confirm the loaded status is spoken once.
3. Move into the grid. Confirm the column, the row, and the value are spoken.
4. Run Describe > Summary Measures. Confirm the result and the histogram description are spoken.
5. Open Probability > Binomial Distribution, choose X < a, and Compute. Confirm the result is spoken after Compute.
6. Open one simulation, then Pause and Resume.

Judge naturalness and anything a student would find confusing.

## ChromeVox (manual, when a Chromebook is available)

ChromeVox cannot be automated reliably. Chromebook testing is pending a borrowed device. When one is available:

1. Open the app and confirm the page title and main heading.
2. Move through the menus and one grid cell.
3. Open `?dataset=weekday-sleep-hours` and confirm the loaded status is spoken once.
4. At a narrow width, switch the Data, Analyze, and Results tabs and confirm the selected tab is spoken.

Until that device is available, record ChromeVox as pending.

## Record

| Check | Pass / needs a wording change | Notes |
|---|---|---|
| NVDA grid, result, and decision sentences | | |
| NVDA dialog-close lead-in bothers a real user | | |
| iPhone VoiceOver, same key flows | | |
| Anything a student would misread | | |
| ChromeVox on a borrowed Chromebook | pending | |

Stop and file a bug if a screen reader cannot reach a control, reads NaN or Infinity, or traps focus.
