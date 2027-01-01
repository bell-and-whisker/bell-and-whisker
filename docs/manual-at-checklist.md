# Manual assistive-technology checklist (Gate 2)

About 20 minutes. Use this after the automated axe and Playwright checks pass. Record the screen reader, browser, and any wording that is wrong or too verbose.

Automated checks cannot hear NVDA, VoiceOver, or ChromeVox. This list is the manual part.

## Setup (2 minutes)

1. Open the deployed app in the browser you are testing.
2. Start the screen reader. Note the version.
3. Load `weekday-sleep-hours` from Workspace > Open Course Dataset.

## NVDA with Chrome or Firefox (6 minutes)

1. Press Tab from the top. Confirm the first stop is “Skip to main content”, then the menus.
2. Open Describe with Alt or the arrow keys. Arrow through the items. Press Escape. Confirm focus returns to Describe.
3. Move into the grid. Arrow to a cell. Confirm NVDA says the column name, the row number, and the value.
4. Press Enter, change the value, press Enter. Confirm the update is spoken once.
5. Hold Shift and press Down. Confirm the selected range is announced, or note if only the focused cell is spoken.
6. Run Describe > Summary Measures. Confirm the table caption and headers are read, and that SD for a one-value column is not read as “NaN”.
7. Open Inference > One Mean, leave a bad summary SD of 0, and Compute. Confirm the error is spoken and says what to fix.

## VoiceOver with Safari (6 minutes)

1. Turn on VoiceOver. Use VO-Right through the header, menus, grid, and results.
2. Open the grid with VO. Confirm row and column headers are spoken with the cell.
3. Open Probability > Binomial Distribution. Choose X < a, Compute. Confirm the result sentence is spoken and distinguishes “less than” from “less than or equal”.
4. Open a histogram. Change the bin width and update. Confirm the graph description changes and the data table is reachable.
5. Turn on Reduce Motion. Open Law of Large Numbers, set seed 2027, Flip 1, Reset, Flip 1 again. Confirm the same first outcome, and that Pause is available.

## ChromeVox on ChromeOS (4 minutes)

1. Open the app. Confirm the page title and the main heading.
2. Use Search+Right through the menus and the grid.
3. Open a course dataset link with `?dataset=`. Confirm the loaded status is spoken once, not repeatedly.
4. At 320 px width, switch the Data, Analyze, and Results tabs. Confirm each tab name and selected state is spoken.

## Record

| Check | Pass / fail | Notes |
|---|---|---|
| NVDA grid headers and range | | |
| NVDA error wording | | |
| VoiceOver calculator and graph | | |
| VoiceOver seed replay | | |
| ChromeVox tabs and status | | |
| Any verbosity or wrong name | | |

Stop if a screen reader cannot reach a control, reads NaN or Infinity, or traps focus.
