import { useEffect, useMemo, useRef, useState } from "react";
import {
  PRIVACY_NOTICE,
  mergeResponses,
  randomSalt,
  rowsToCsv,
  signResponse,
  validateAnswers,
  validateDefinition,
  type MergeResult,
  type SurveyDefinition,
  type SurveyQuestion,
} from "../survey/survey";
import { readZip, zipTextFiles } from "../survey/zip";
import { DownloadBlockedError, saveTextFile } from "../workspace/persist";
import { Phrase } from "../i18n/Phrase";
import { t } from "../i18n/runtime";

type Tab = "build" | "take" | "merge";

const BLANK: SurveyQuestion = { id: "sleep_hrs", label: "Typical hours of sleep per night", type: "number", min: 0, max: 24, required: true };

export function SurveyPanel(props: {
  initialTab?: Tab;
  hosted?: SurveyDefinition | null;
  onAnnounce: (message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>(props.initialTab ?? "build");
  return (
    <div>
      <p className="note"><Phrase text="Legacy option. The recommended class survey is a Canvas graded survey. Use Workspace > Import Canvas survey results for the Student Analysis CSV." /></p>
      <p className="note"><strong><Phrase text="Privacy notice:" /></strong> <Phrase text={PRIVACY_NOTICE} /></p>
      <div className="btnrow" role="tablist" aria-label={t("Survey tools")}>
        {([
          ["build", "Survey builder"],
          ["take", "Take survey"],
          ["merge", "Merge submissions"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? undefined : "secondary"}
            onClick={() => setTab(id)}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {tab === "build" && <Builder onAnnounce={props.onAnnounce} />}
      {tab === "take" && <TakeSurvey hosted={props.hosted ?? null} onAnnounce={props.onAnnounce} />}
      {tab === "merge" && <Merger onAnnounce={props.onAnnounce} />}
    </div>
  );
}

function Builder({ onAnnounce }: { onAnnounce: (m: string) => void }) {
  const [surveyId, setSurveyId] = useState("sp27-60702-v1");
  const [title, setTitle] = useState("Introduction to Statistics Spring 2027 V2 Class Survey");
  const [questions, setQuestions] = useState<SurveyQuestion[]>([
    BLANK,
    { id: "commute", label: "Primary commute mode", type: "choice", options: ["Drive", "Bus", "Walk/Bike", "Remote"], required: true },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [invalidId, setInvalidId] = useState<string | null>(null);

  function update(i: number, patch: Partial<SurveyQuestion>) {
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const missing: Array<{ id: string; label: string }> = [];
        if (!surveyId.trim()) missing.push({ id: "survey-id", label: "Survey id" });
        if (!title.trim()) missing.push({ id: "survey-title", label: "Survey title" });
        questions.forEach((q, i) => {
          if (!q.id.trim()) missing.push({ id: `qid-${i}`, label: `Question ${i + 1} id` });
          if (!q.label.trim()) missing.push({ id: `qlabel-${i}`, label: `Question ${i + 1} label` });
          if (q.type === "choice" && (q.options ?? []).map((o) => o.trim()).filter(Boolean).length < 2) {
            missing.push({ id: `qopt-${i}`, label: `Question ${i + 1} choices` });
          }
        });
        if (missing.length) {
          const message = `The survey definition is missing required fields: ${missing.map((item) => item.label).join(", ")}.`;
          setError(message);
          setInvalidId(missing[0].id);
          window.setTimeout(() => document.getElementById(missing[0].id)?.focus(), 0);
          return;
        }
        try {
          const def = validateDefinition({
            format: "bw-survey",
            schemaVersion: 1,
            surveyId: surveyId.trim(),
            title: title.trim(),
            createdAt: new Date().toISOString(),
            salt: randomSalt(),
            questions: questions.map((q) => ({
              ...q,
              id: q.id.trim(),
              label: q.label.trim(),
              options: q.type === "choice" ? (q.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined,
            })),
          });
          void saveTextFile(`${def.surveyId}.bw-survey.json`, JSON.stringify(def, null, 2), "application/json").then(() => {
            onAnnounce(`Saved survey definition ${def.surveyId}.`);
          }).catch((err: unknown) => {
            onAnnounce(err instanceof DownloadBlockedError ? err.message : "The survey definition could not be saved.");
          });
          setError(null);
          setInvalidId(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : "The survey could not be saved.");
        }
      }}
    >
      <div className="field">
        <label htmlFor="survey-id">{t("Survey id")}</label>
        <input id="survey-id" value={surveyId} aria-invalid={invalidId === "survey-id" || undefined} aria-describedby={invalidId === "survey-id" ? "survey-build-error" : undefined} onChange={(e) => setSurveyId(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="survey-title">{t("Survey title")}</label>
        <input id="survey-title" value={title} aria-invalid={invalidId === "survey-title" || undefined} aria-describedby={invalidId === "survey-title" ? "survey-build-error" : undefined} onChange={(e) => setTitle(e.target.value)} />
      </div>
      {questions.map((q, i) => (
        <fieldset key={i} className="survey-q">
          <legend><Phrase text={`Question ${i + 1}`} /></legend>
          <div className="field">
            <label htmlFor={`qid-${i}`}>{t("Question id")}</label>
            <input id={`qid-${i}`} value={q.id} aria-invalid={invalidId === `qid-${i}` || undefined} onChange={(e) => update(i, { id: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`qlabel-${i}`}>{t("Question label")}</label>
            <input id={`qlabel-${i}`} value={q.label} aria-invalid={invalidId === `qlabel-${i}` || undefined} onChange={(e) => update(i, { label: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`qtype-${i}`}>{t("Question type")}</label>
            <select id={`qtype-${i}`} value={q.type} onChange={(e) => update(i, { type: e.target.value as SurveyQuestion["type"] })}>
              <option value="number"><Phrase text="Number" /></option>
              <option value="choice"><Phrase text="Choice" /></option>
              <option value="text"><Phrase text="Text" /></option>
            </select>
          </div>
          {q.type === "number" && (
            <>
              <div className="field">
                <label htmlFor={`qmin-${i}`}>{t("Minimum")}</label>
                <input id={`qmin-${i}`} type="number" value={q.min ?? ""} onChange={(e) => update(i, { min: e.target.value === "" ? undefined : Number(e.target.value) })} />
              </div>
              <div className="field">
                <label htmlFor={`qmax-${i}`}>{t("Maximum")}</label>
                <input id={`qmax-${i}`} type="number" value={q.max ?? ""} onChange={(e) => update(i, { max: e.target.value === "" ? undefined : Number(e.target.value) })} />
              </div>
            </>
          )}
          {q.type === "choice" && (
            <div className="field">
              <label htmlFor={`qopt-${i}`}>{t("Choices, separated by commas")}</label>
              <input id={`qopt-${i}`} value={(q.options ?? []).join(", ")} aria-invalid={invalidId === `qopt-${i}` || undefined} onChange={(e) => update(i, { options: e.target.value.split(",").map((s) => s.trim()) })} />
            </div>
          )}
          <label className="check">
            <input type="checkbox" checked={!!q.required} onChange={(e) => update(i, { required: e.target.checked })} />
            Required
          </label>
        </fieldset>
      ))}
      <div className="btnrow">
        <button type="button" className="secondary" onClick={() => setQuestions((qs) => [...qs, { id: `q${qs.length + 1}`, label: "New question", type: "text", required: false }])}>
          Add question
        </button>
        <button type="submit">{t("Export survey definition")}</button>
      </div>
      {error && <p id="survey-build-error" className="alert" role="alert">{error}</p>}
      <p className="meta-line"><Phrase text="The definition file includes a random salt used only to detect damaged or casually edited response files. A no-server app cannot stop a determined student from forging a file." /></p>
    </form>
  );
}

function TakeSurvey({ hosted, onAnnounce }: { hosted: SurveyDefinition | null; onAnnounce: (m: string) => void }) {
  const [def, setDef] = useState<SurveyDefinition | null>(hosted);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (hosted) setDef(hosted);
  }, [hosted]);

  async function onDefFile(file: File) {
    try {
      const parsed = validateDefinition(JSON.parse(await file.text()));
      setDef(parsed);
      setAnswers({});
      setErrors([]);
      onAnnounce(`Opened survey ${parsed.title}.`);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "The survey file could not be opened."]);
    }
  }

  const fields = useMemo(() => def?.questions ?? [], [def]);

  return (
    <div>
      <div className="field">
        <label htmlFor="survey-def-file">{t("Open a survey definition")}</label>
        <input id="survey-def-file" type="file" accept=".json,application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onDefFile(f); }} />
      </div>
      {!def && <p><Phrase text="Open the survey file from your instructor, or use the survey link they posted." /></p>}
      {def && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const typed: Record<string, string | number> = {};
            for (const q of def.questions) {
              const raw = answers[q.id] ?? "";
              typed[q.id] = q.type === "number" && raw !== "" ? Number(raw) : raw;
            }
            const next = validateAnswers(def, typed);
            setErrors(next);
            if (next.length) return;
            void signResponse(def, typed).then(async (resp) => {
              try {
                await saveTextFile(`response-${def.surveyId}.bw-resp.json`, JSON.stringify(resp, null, 2), "application/json");
                onAnnounce("Downloaded the response file. Upload it to the Canvas assignment.");
              } catch (err) {
                onAnnounce(err instanceof DownloadBlockedError ? err.message : "The response file could not be saved.");
              }
            });
          }}
        >
          <h3>{def.title}</h3>
          <p className="note"><strong><Phrase text="Privacy notice:" /></strong> <Phrase text={PRIVACY_NOTICE} /></p>
          {fields.map((q) => (
            <div className="field" key={q.id}>
              <label htmlFor={`ans-${q.id}`} lang="en">{q.label}{q.required ? " (required)" : ""}</label>
              {q.type === "choice" ? (
                <select id={`ans-${q.id}`} value={answers[q.id] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}>
                  <option value=""><Phrase text="Choose one" /></option>
                  {(q.options ?? []).map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input
                  id={`ans-${q.id}`}
                  type={q.type === "number" ? "number" : "text"}
                  value={answers[q.id] ?? ""}
                  onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                />
              )}
            </div>
          ))}
          {errors.length > 0 && (
            <div className="alert" role="alert">
              <ul>{errors.map((err) => <li key={err}>{err}</li>)}</ul>
            </div>
          )}
          <button type="submit">{t("Download response file")}</button>
        </form>
      )}
    </div>
  );
}

function Merger({ onAnnounce }: { onAnnounce: (m: string) => void }) {
  const [def, setDef] = useState<SurveyDefinition | null>(null);
  const [result, setResult] = useState<MergeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pendingZip = useRef<File | null>(null);
  const defRef = useRef<SurveyDefinition | null>(null);

  async function mergeZip(definition: SurveyDefinition, file: File) {
    try {
      const entries = await readZip(await file.arrayBuffer());
      const files = zipTextFiles(entries);
      const merged = await mergeResponses(definition, files);
      setResult(merged);
      setError(null);
      onAnnounce(`Merged ${merged.accepted} responses. ${merged.rejected.length} file(s) were rejected.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The ZIP could not be read.");
    }
  }

  async function onDef(file: File) {
    try {
      const parsed = validateDefinition(JSON.parse(await file.text()));
      defRef.current = parsed;
      setDef(parsed);
      setError(null);
      setResult(null);
      const waiting = pendingZip.current;
      pendingZip.current = null;
      if (waiting) await mergeZip(parsed, waiting);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The survey definition could not be opened.");
    }
  }

  async function onZip(file: File) {
    const definition = defRef.current;
    if (!definition) {
      pendingZip.current = file;
      setError("Open the survey definition before the submissions ZIP.");
      return;
    }
    await mergeZip(definition, file);
  }

  return (
    <div>
      <p><Phrase text="Drop the Canvas submissions ZIP here. Merging stays in this browser. Do not share the raw ZIP." /></p>
      <div className="field">
        <label htmlFor="merge-def">{t("Survey definition")}</label>
        <input id="merge-def" type="file" accept=".json,application/json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onDef(f); }} />
      </div>
      <div className="field">
        <label htmlFor="merge-zip">{t("Canvas submissions ZIP")}</label>
        <input id="merge-zip" type="file" accept=".zip,application/zip" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onZip(f); }} />
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      {result && (
        <div>
          <p className="meta-line">Accepted {result.accepted}. Rejected {result.rejected.length}. Older duplicates dropped: {result.duplicatesDropped}. Canvas names and IDs are not included in the export.</p>
          {result.rejected.length > 0 && (
            <div className="tablewrap" tabIndex={0} role="region" aria-label={t("Rejected response files")}>
              <table>
                <caption>Rejected files</caption>
                <thead><tr><th scope="col">File</th><th scope="col">Reason</th></tr></thead>
                <tbody>
                  {result.rejected.map((r) => <tr key={r.file}><td>{r.file}</td><td>{r.reason}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
          {result.kFlags.length > 0 ? (
            <div className="alert" role="alert">
              <strong>k-anonymity check:</strong> some answer combinations have fewer than 5 responses. Bin or suppress them before publishing.
              <ul>{result.kFlags.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ) : (
            <p className="note">k-anonymity check: every choice value and pair has at least 5 responses.</p>
          )}
          <div className="tablewrap" tabIndex={0} role="region" aria-label={t("Anonymized survey preview")}>
            <table>
              <caption>Anonymized responses</caption>
              <thead><tr>{result.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {result.rows.map((row, i) => (
                  <tr key={i}>{result.columns.map((c) => <td key={c}>{String(row[c] ?? "")}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => {
              void saveTextFile(`survey-${def?.surveyId ?? "section"}.csv`, rowsToCsv(result.columns, result.rows), "text/csv").then(
                () => onAnnounce("Exported the anonymized survey CSV."),
                (err: unknown) => onAnnounce(err instanceof DownloadBlockedError ? err.message : "The survey CSV could not be saved."),
              );
            }}
          >
            Export anonymized CSV
          </button>
        </div>
      )}
    </div>
  );
}
