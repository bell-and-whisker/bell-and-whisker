# Canvas class survey

This is the recommended way to collect the Introduction to Statistics class survey. Students answer in Canvas. You download one CSV and drop it into Bell and Whisker. The old in-app survey builder is still available as a legacy option.

The survey package is `public/surveys/stat-c1000-class-survey-qti.zip`. Rebuild it with `python3 scripts/generate-canvas-qti.py` after editing `src/survey/class-survey.json`.

## Use a graded survey

Use a **graded survey** worth 1 or 2 points for completion. Do not use an ungraded survey if you need the response spreadsheet.

- In Classic Quizzes, choose **Graded Survey**.
- In New Quizzes, choose the graded Survey type.

As of February 2026, an ungraded New Quizzes survey does not offer the Student Analysis CSV export. A graded survey does. The points are for completing the survey, not for correct answers.

Anonymous or named collection is your choice. If the survey is anonymous, the CSV should already omit names. The app still drops name, id, SIS id, and section columns if they are present.

## Import the QTI package

1. In the Canvas course, open **Settings**.
2. Click **Import Course Content**.
3. Set Content Type to **QTI .zip file**.
4. Choose `stat-c1000-class-survey-qti.zip`.
5. If you want New Quizzes, and the course offers it, you can check **Convert content to New Quizzes**. Leave that unchecked to import a Classic quiz.
6. Click **Import** and wait until the import says Completed.
7. Open **Quizzes** and open **Introduction to Statistics Class Survey**.

The package includes Canvas metadata that asks for a graded survey worth 2 points. A QTI zip import does not always keep that quiz type. Check the imported item before you publish it.

### If Classic Quizzes imported it as a regular quiz

1. Open the quiz and click **Edit**.
2. Set **Quiz Type** to **Graded Survey**.
3. Set the points to 1 or 2.
4. Leave anonymous submissions off, or turn them on if you want an anonymous survey.
5. Save, then publish.

### If New Quizzes imported it as a regular quiz

New Quizzes does not let you change the quiz type after the quiz is saved.

1. Prefer importing the QTI file as a Classic quiz, then set that Classic quiz to **Graded Survey**.
2. If you need New Quizzes, use **Migrate** on that Classic graded survey, if your course offers Migrate. Check that the migrated item is a graded survey.
3. If Migrate is not available, create a new New Quizzes item, set Quiz Type to the graded Survey option before you save, and add the same questions. New Quizzes does not let you change the type later.
4. Publish the survey.

Do one test import in your real Canvas course before students use it. Confirm the question text, the graded survey type, and that a Student Analysis CSV downloads after a test submission.

## Students

Publish the survey and tell students to open it in Canvas and submit it. They do not download a response file, and they do not upload anything to Bell and Whisker.

## Download Student Analysis

Classic Quizzes:

1. Open the survey.
2. Open **Survey Statistics** or **Quiz Statistics**. This link appears after at least one submission.
3. Click **Student Analysis**.
4. Save the CSV.

New Quizzes:

1. Open the graded survey.
2. Open the **Reports** tab, or the quiz reports page.
3. Generate the **Student Analysis** report.
4. Click **Export CSV**.

## Open the CSV in Bell and Whisker

1. Open Bell and Whisker.
2. Choose **Workspace > Import Canvas survey results**, or drop the CSV on the data grid.
3. The main file is the New Quizzes Student Analysis CSV from a graded survey. The app drops name, sortable name, id, user id, SIS id, SIS login, login id, email, section, and similar Canvas identity columns, matching those headers without regard to case or punctuation. If a remaining answer still looks like an email, or matches a name that was removed, the app warns before opening. It proposes a short column name and a numeric or categorical type for each question. You can rename a column or change its type before opening.
4. The app checks each categorical column and says when a category has fewer than 5 responses. You can open the table and keep working. Pairwise combinations are checked only if you turn on **Stricter check**.
5. **Save cleaned CSV**, export, copy, and share ask you to merge small categories into Other, suppress them, or choose **I understand, save anyway**.

The import stays in the browser. It does not upload the Canvas file.

## FERPA

The original responses stay in Canvas. Do not post the Student Analysis CSV, because that file can include student names and IDs. The cleaned table in Bell and Whisker has no names, Canvas IDs, or section IDs. Share only the cleaned file, and only with people who are allowed to see class data.
