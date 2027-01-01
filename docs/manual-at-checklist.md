# Human screen-reader follow-up

Automated checks already cover names, labels, keyboard access, and the phrases NVDA speaks. The remaining human check is whether the app is usable and clear for someone who uses a screen reader.

Do this after the pull-request checks pass. ChromeVox on a Chromebook stays manual until a device is available.

## What the automated NVDA run covers

The **Screen readers** workflow on GitHub Actions runs NVDA with Chrome. The latest completed run passed 7 of 7 flows and saved a transcript for each flow. That run covers the listening step: opening a course dataset, moving through the grid, Summary Measures and the histogram description, a binomial probability, a One Mean decision, simulation Pause and Resume, and the survey builder error.

Topher does not need to download those transcripts or judge NVDA by ear. Anyone who wants the spoken-phrase logs can open the repository on GitHub, go to **Actions**, open the **Screen readers** workflow, and download the `nvda-chrome-transcripts` artifact from the latest run on `main`, or from a pull request labeled `sr-check`.

NVDA's **Tools > Speech Viewer** is an optional text view of what NVDA is saying. It is a convenience for a sighted person sitting with a tester. It is not a required review step.

## Main human check

The main check is a review by an experienced screen-reader user. Good reviewers include a DSPS alternate-media or assistive-technology specialist at Ventura College, or a student who uses a screen reader daily.

Hand that person `docs/screen-reader-tester-script.md`. The script takes about 15 minutes. It uses the public test site, and it does not involve student data.

Ask the tester to say which screen reader, browser, and device they used, and to fill in the feedback table. A wording change is worth filing when a task was hard to finish, a result was hard to understand, or the known dialog-close lead-in got in the way.

Known NVDA and Chrome quirk: after Summary Measures or One Mean closes, NVDA may first say “Bell and Whisker, document” and “Skip to main content”, then read the results heading, the status, and, for One Mean, the decision sentence. Focus does land on the results heading. This lead-in is NVDA re-announcing the document after the dialog closes. It is verbose, and it does not by itself fail WCAG. Ask the experienced tester whether it bothers them.

## Optional iPhone VoiceOver smoke test

This step is optional for Topher. It is a smoke test only, not a judgment of wording or naturalness.

iOS VoiceOver cannot be automated in this CI. macOS VoiceOver also did not produce a transcript: GitHub could not assign a `macos-latest` runner, and an earlier Intel runner could not start VoiceOver. The macOS VoiceOver jobs stay in the workflow for a manual **Run workflow** try. They do not run nightly, and they do not gate CI.

On an iPhone, with VoiceOver on and Safari:

1. Open `APP_URL?dataset=weekday-sleep-hours`. Replace `APP_URL` with the current app address.
2. Can you reach the menus, the grid, and the Compute buttons?
3. Run Describe > Summary Measures. Does the result get read out at all?
4. Open Probability > Binomial Distribution and Compute. Does a result get read out at all?

Stop if a control cannot be reached, or if a result is never spoken. Leave questions of clarity and comfort to the experienced screen-reader reviewer.

## ChromeVox (manual, when a Chromebook is available)

ChromeVox cannot be automated reliably. Chromebook testing is pending a borrowed device. When one is available:

1. Open the app and confirm the page title and main heading.
2. Move through the menus and one grid cell.
3. Open `?dataset=weekday-sleep-hours` and confirm the loaded status is spoken once.
4. At a narrow width, switch the Data, Analyze, and Results tabs and confirm the selected tab is spoken.

Until that device is available, record ChromeVox as pending.

## Record

| Check | Pass / needs a change | Notes |
|---|---|---|
| Automated NVDA workflow, 7 of 7 flows | | |
| Experienced screen-reader review | | |
| Optional iPhone VoiceOver smoke test | optional | |
| ChromeVox on a borrowed Chromebook | pending | |

Stop and file a bug if a screen reader cannot reach a control, reads NaN or Infinity, or traps focus.
