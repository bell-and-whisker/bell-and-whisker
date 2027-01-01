#!/usr/bin/env python3
"""Build a Canvas QTI 1.2 zip for the Introduction to Statistics class survey.

Numeric items are fill-in-the-blank questions with a units hint, because
New Quizzes surveys launched without a numeric type. The package asks for a
graded survey worth 2 points. A QTI zip import may still arrive as a regular
quiz, so the how-to tells the instructor to check the quiz type after import.

No student responses are included.
"""

from __future__ import annotations

import json
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
SPEC = ROOT / "src" / "survey" / "class-survey.json"
OUT = ROOT / "public" / "surveys" / "stat-c1000-class-survey-qti.zip"
QUIZ_FILE = "stat-c1000-class-survey.xml"
META_FILE = "assessment_meta.xml"


def meta(label: str, value: str) -> str:
    return (
        "<qtimetadatafield>"
        f"<fieldlabel>{escape(label)}</fieldlabel>"
        f"<fieldentry>{escape(value)}</fieldentry>"
        "</qtimetadatafield>"
    )


def choice_item(question: dict) -> str:
    ident = question["id"]
    labels = []
    conditions = []
    for index, option in enumerate(question["options"]):
        answer_id = f"{ident}_{index}"
        labels.append(
            f'<response_label ident="{escape(answer_id)}">'
            f"<material><mattext texttype=\"text/plain\">{escape(option)}</mattext></material>"
            "</response_label>"
        )
        # Canvas drops a choice question that has no key. Survey questions are
        # not scored, so the first option is marked and points stay at 0.
        score = "100" if index == 0 else "0"
        conditions.append(
            "<respcondition>"
            f"<conditionvar><varequal respident=\"response1\">{escape(answer_id)}</varequal></conditionvar>"
            f"<setvar varname=\"SCORE\" action=\"Set\">{score}</setvar>"
            "</respcondition>"
        )
    return f"""<item ident="{escape(ident)}" title="{escape(question['label'])}">
  <itemmetadata><qtimetadata>
    {meta("question_type", "multiple_choice_question")}
    {meta("points_possible", "0")}
    {meta("bw_column", ident)}
  </qtimetadata></itemmetadata>
  <presentation>
    <material><mattext texttype="text/plain">{escape(question["label"])}</mattext></material>
    <response_lid ident="response1" rcardinality="Single">
      <render_choice>{''.join(labels)}</render_choice>
    </response_lid>
  </presentation>
  <resprocessing>{''.join(conditions)}</resprocessing>
</item>"""


def blank_item(question: dict) -> str:
    ident = question["id"]
    return f"""<item ident="{escape(ident)}" title="{escape(question['label'])}">
  <itemmetadata><qtimetadata>
    {meta("question_type", "short_answer_question")}
    {meta("points_possible", "0")}
    {meta("bw_column", ident)}
  </qtimetadata></itemmetadata>
  <presentation>
    <material><mattext texttype="text/plain">{escape(question["label"])}</mattext></material>
    <response_str ident="response1" rcardinality="Single">
      <render_fib><response_label ident="answer1"/></render_fib>
    </response_str>
  </presentation>
</item>"""


def quiz_xml(spec: dict) -> str:
    items = [
        choice_item(question) if question["type"] == "choice" else blank_item(question)
        for question in spec["questions"]
    ]
    title = escape(spec["title"])
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<questestinterop xmlns="http://www.imsglobal.org/xsd/ims_qtiasiv1p2">
  <assessment ident="stat_c1000_class_survey" title="{title}">
    <qtimetadata>
      {meta("quiz_type", "graded_survey")}
      {meta("points_possible", str(spec.get("points", 2)))}
    </qtimetadata>
    <section ident="root_section">
      {''.join(items)}
    </section>
  </assessment>
</questestinterop>
"""


def assessment_meta(spec: dict) -> str:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<quiz identifier="stat_c1000_class_survey"
      xmlns="http://canvas.instructure.com/xsd/cccv1p0"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <title>{escape(spec["title"])}</title>
  <description>Class survey for Introduction to Statistics. Completion credit only. Not scored by answer.</description>
  <quiz_type>graded_survey</quiz_type>
  <points_possible>{spec.get("points", 2)}</points_possible>
  <anonymous_submissions>false</anonymous_submissions>
</quiz>
"""


def manifest() -> str:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="stat_c1000_class_survey_qti" xmlns="http://www.imsglobal.org/xsd/imscp_v1p1">
  <organizations/>
  <resources>
    <resource identifier="stat_c1000_class_survey" type="imsqti_xmlv1p2" href="{QUIZ_FILE}">
      <file href="{QUIZ_FILE}"/>
      <file href="{META_FILE}"/>
    </resource>
  </resources>
</manifest>
"""


def main() -> None:
    spec = json.loads(SPEC.read_text())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("imsmanifest.xml", manifest())
        zf.writestr(QUIZ_FILE, quiz_xml(spec))
        zf.writestr(META_FILE, assessment_meta(spec))
    print(f"Wrote {OUT.relative_to(ROOT)} with {len(spec['questions'])} questions")


if __name__ == "__main__":
    main()
