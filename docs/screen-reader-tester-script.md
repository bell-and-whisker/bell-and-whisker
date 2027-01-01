# Screen-reader tester script

Thank you for trying this. The session should take about 15 minutes. Please use the screen reader, browser, and device you normally use. There is no wrong way to move through the page, and you can stop at any time.

## What this is

Bell and Whisker is a free statistics app for Introduction to Statistics at Ventura College. Students use it to open a small data table, make a graph, and run a calculation in the browser.

This is a test site, not the copy students will be required to use. The tables on the site are practice data for the course. No student data is involved, and you do not need an account.

Please open this link:

APP_URL?dataset=weekday-sleep-hours

Replace `APP_URL` with the current app address, including the trailing path when the app is not at the site root.

Before you start, please tell us:

- Which screen reader you used
- Which browser you used
- Which device you used (for example, a Windows laptop, a Mac, or a phone)

## Tasks

For each task, please try it the way you usually would. Then say whether you could do it, and what, if anything, was confusing.

### 1. Open the dataset

Open the link above.

What should happen: the page says the weekday sleep hours table has loaded. You should be able to find the table, which has 15 rows and one column named Sleep.

### 2. Explore the grid

Move into the data table. Read a few cells, including the first sleep value and the next row.

What should happen: you can tell which column you are in, which row you are on, and what the value is. The first data row should be announced as row 1. Arrow keys should move you, and you should be able to leave the table.

### 3. Summary Measures and the histogram

Open the Describe menu, choose Summary Measures, and choose Compute. Then find the histogram that appears with the result.

What should happen: the result is read out, including a summary of the Sleep column. The histogram has a description you can hear, such as what the bars show and which bar is tallest. You should not hear a blank or unfinished description.

### 4. A binomial probability

Open the Probability menu and choose Binomial Distribution. Leave the number of trials at 10 and the chance of success at 0.5. Set Area to “Left: X < a” and leave the cutoff at 5. Choose Compute.

What should happen: nothing important is announced as a finished probability before you choose Compute. After Compute, the result is read out. It should say the probability that X is less than 5, and give a number near 0.3770.

### 5. A One Mean test and its decision

Go back to the sleep hours page if you left it. Open the Inference menu and choose One Mean. Set the null value to 8, then choose Compute.

What should happen: the result is read out. You should hear a decision sentence that says whether the test rejects the null hypothesis. The null hypothesis should be spoken in a way you can follow, such as “H-naught”, rather than as a confusing symbol.

### 6. Pause and resume a simulation

Open the Simulate menu and choose Simulations Hub. Open Law of Large Numbers. Set Speed to Slow, choose Flip 100, then Pause, then Resume.

What should happen: Pause and Resume are announced. You can tell that the simulation stopped, and that it started again.

### 7. Copy a result

Return to the sleep hours results, or run Summary Measures again if the result is gone. Find Copy table as CSV and use it.

What should happen: you can find the copy control, and the app confirms that the table was copied, or it gives you the table text if copying is blocked.

### 8. The survey form error

Open the Workspace menu and choose Survey Builder & Merger (legacy). Clear the Survey title if it has any text. Choose Export survey definition.

What should happen: the app says which required field is missing, including Survey title. Focus moves to that field so you can fix it.

## One known announcement

After Summary Measures or One Mean, some screen readers first say the page name and “Skip to main content”, and then read the result. The result itself should still be there.

Please tell us whether that extra opening bothers you, or whether you would want it removed.

## Spanish mode (about 5 minutes)

If you have time, switch the app to Spanish and repeat a short pass. Open Workspace, choose Spanish mode, and confirm the page language is Spanish. The review banner should be readable, and its English description should be available.

Then:

1. Open the weekday sleep hours table and move through a few cells. Column name Sleep may stay in English because it is a data name.
2. Open Describe, choose Summary Measures, and choose Compute. Listen for the result and the histogram description.
3. Open Inference, choose One Mean, set the null value to 8, and choose Compute. Listen for the decision sentence.
4. If a word is still in English, note whether it was announced as English or read with Spanish pronunciation.

Please say whether the Spanish labels, dialogs, and announcements were understandable.

## Feedback

| Task | Could you do it? (Y/N) | What was confusing? | Severity (low, medium, or high) |
|---|---|---|---|
| 1. Open the dataset | | | |
| 2. Explore the grid | | | |
| 3. Summary Measures and the histogram | | | |
| 4. Binomial probability | | | |
| 5. One Mean test and its decision | | | |
| 6. Pause and resume a simulation | | | |
| 7. Copy a result | | | |
| 8. Survey form error | | | |
| Dialog-close lead-in | | | |
| Spanish mode | | | |

Anything else you want us to know:

Thank you. Your notes will help make the app clearer for students who use a screen reader.
