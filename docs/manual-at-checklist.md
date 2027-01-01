# Human screen-reader follow-up

About 10 minutes. Automated checks already cover names, labels, keyboard access, and the phrases NVDA and VoiceOver speak. This follow-up is for naturalness, verbosity, and anything a STAT C1000 student would find confusing.

Do this after the pull-request checks pass. ChromeVox stays manual. Chromebook testing is pending a borrowed device.

## Open the latest transcripts (2 minutes)

1. Open the repository on GitHub and go to **Actions**.
2. Open the **Screen readers** workflow.
3. Open the latest run on `main`, or the latest run of a pull request labeled `sr-check`.
4. Under **Artifacts**, download `nvda-chrome-transcripts`, `voiceover-chrome-transcripts`, and `voiceover-safari-transcripts`.
5. Unzip each artifact and open the `.md` files. Each file is the spoken-phrase log for one flow.

You can also start a run yourself: **Actions → Screen readers → Run workflow**. Nightly runs use the same workflow.

If a transcript is missing, note the workflow run link and continue with the live checks below.

## Read or listen (5 minutes)

Skim these transcripts, or run the same flow live with NVDA and Chrome, or VoiceOver and Safari:

1. `dataset-and-grid.md` — opening `?dataset=weekday-sleep-hours` and moving through the grid.
2. `menus-and-dialog.md` — each top menu and the Summary Measures dialog.
3. `describe-summary-histogram.md` — the summary announcement and the histogram description.
4. `probability-calculator.md` — the binomial result, which should be spoken after Compute.
5. `inference-decision.md` — the One Mean decision sentence.
6. `simulation-pause-resume.md` and `survey-builder.md` — Pause and Resume, then survey labels and the empty-title error.

Judge only these questions:

- Does the sentence sound natural when spoken, or does it sound like a label pasted together?
- Is anything repeated so often that a student would lose the result?
- Would a student know what to do next after the error or the decision sentence?
- Does the grid tell the student the column, the row, and the value without extra hunting?

Missing labels are already covered by the automated checks. Do not spend this time re-checking every control name.

## ChromeVox (manual, when a Chromebook is available)

ChromeVox cannot be automated reliably. When a borrowed Chromebook is available:

1. Open the app and confirm the page title and main heading.
2. Move through the menus and one grid cell.
3. Open `?dataset=weekday-sleep-hours` and confirm the loaded status is spoken once.
4. At a narrow width, switch the Data, Analyze, and Results tabs and confirm the selected tab is spoken.

Until that device is available, record ChromeVox as pending.

## Record

| Check | Pass / needs a wording change | Notes |
|---|---|---|
| Grid speech sounds usable | | |
| Result and decision sentences sound natural | | |
| Errors say what to fix without extra chatter | | |
| Anything a student would misread | | |
| ChromeVox on a borrowed Chromebook | pending | |

Stop and file a bug if a screen reader cannot reach a control, reads NaN or Infinity, or traps focus. Those failures should already fail the automated runs.
