import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BarChart,
  BoxplotChart,
  DotplotChart,
  HistogramChart,
  PieChart,
  ScatterChart,
  ChartActionsContext,
} from "./charts/Charts";
import { tableFromText, tableToCsv, tableToTsv, CsvError } from "./data/csv";
import { isDatasetId, parseVersionedData } from "./data/data-url";
import { parseInlineData, readUrlState } from "./data/url";
import { DataGrid } from "./grid/DataGrid";
import {
  boxplotStats,
  collectNumeric,
  collectPairs,
  contingencyFromSummary,
  contingencyTable,
  formatDisplay,
  formatInteger,
  formatNumber,
  formatPValue,
  formatPercent,
  formatPlaces,
  frequencyTable,
  groupFrequencyOther,
  groupedFrequencyTable,
  countsFromSummary,
  simulateSampleProportions,
  histogramBins,
  ignoredTextNote,
  locatorPercentile,
  sortedCopy,
  niceHistogramDefaults,
  linearFit,
  meanResponseInterval,
  predict,
  predictionInterval,
  residuals,
  slopeInterval,
  summaryMeasures,
  type LinearFit,
} from "./stats";
import type { SurveyDefinition } from "./survey/survey";
import type { CanvasImportResult } from "./survey/canvas-analysis";
import { kAnonymityFlags, mergeSmallCategories, suppressSmallCategories } from "./survey/k-anonymity";
import type { HelpTopic } from "./ui/HelpPages";
import { focusResultsHeading, ModalDialog } from "./ui/ModalDialog";
import type { InferenceCard, InferenceProc } from "./ui/InferencePanel";
import type { ProbProc } from "./ui/ProbabilityPanel";
import type { SimulatorRequest } from "./ui/SimulatorDialog";
import type { SimKind } from "./stats/trial-sims";
import { loadFeature, useFeature } from "./ui/use-feature";
import { GroupedBarChart, GroupedBoxplotChart, QQChart, TimeSeriesChart } from "./charts/MoreCharts";
import { groupedSummary, groupedValues, normalQQ, stemAndLeaf, twoWayCounts } from "./stats/describe-extra";
import { MENUS, type MenuItem } from "./ui/menus";
import { decodeShareState, DownloadBlockedError, encodeShareState, loadWorkspace, saveTextFile, saveWorkspace, storageAvailable } from "./workspace/persist";
import { publicPageUrl } from "./public-url";
import { inferenceRecipeFromOptions, missingRecipeColumn, parseProject, type AnalysisRecipe } from "./workspace/project";
import { decodeWhere, describeWhere, encodeWhere, rowsMatching } from "./stats/where";
import { emptyWhere, WhereFields, whereFromDraft, type WhereDraft } from "./ui/WhereFields";
import { assetUrl } from "./base-url";
import { spokenMath } from "./ui/stat-text";
import { DisplayDigits } from "./ui/DisplayDigits";
import { ResultsErrorBoundary } from "./ui/ResultsErrorBoundary";
import { applyDocumentLanguage, readLanguage, saveLanguage, TRANSLATION_REVIEWED, type Language } from "./i18n/language";
import { applyTheme, readTheme, saveTheme, type ThemeName } from "./ui/theme";
import { setSpanishModule, t } from "./i18n/runtime";
import { Data, Phrase } from "./i18n/Phrase";
import { interpret } from "./stats/interpret";
import { analysisSteps, decodeAnalysisLink, encodeAnalysisLink } from "./workspace/share-recipe";
import { statusSpeech, tableSizeLabel } from "./ui/a11y-text";

interface ManifestEntry {
  slug: string;
  name: string;
  file?: string;
  rows: number;
  columns: string[];
  aliases?: string[];
  replacedBy?: string;
  benchmark?: boolean;
}

type ActiveView =
  | { kind: "empty" }
  | { kind: "analysis" }
  | { kind: "probability"; proc: ProbProc }
  | { kind: "hub" }
  | { kind: "outlier" }
  | { kind: "survey" };

type ResultKind =
  | "summary"
  | "frequency"
  | "histogram"
  | "boxplot"
  | "dotplot"
  | "bar"
  | "pie"
  | "scatter"
  | "regression"
  | "contingency"
  | "stem"
  | "timeseries"
  | "qq"
  | "sampling-dist"
  | "notice";

interface ResultState {
  kind: ResultKind;
  title: string;
  column?: string;
  x?: string;
  y?: string;
  message?: string;
  replacedBy?: string;
  binStart?: number;
  binWidth?: number;
  group?: string;
  percent?: "count" | "row" | "col" | "total";
  stacked?: boolean;
  countColumns?: string[];
  otherRule?: "none" | "below" | "top";
  otherValue?: number;
  histScale?: "frequency" | "relative" | "density";
  markMean?: boolean;
  markMedian?: boolean;
  columns?: string[];
  where?: import("./stats/where").WhereSpec;
  countColumn?: string;
  pareto?: boolean;
  simP?: string;
  simN?: string;
  simRuns?: string;
  simSeed?: string;
  graphTitle?: string;
  graphX?: string;
  graphY?: string;
  predictX?: string;
}

const EMPTY_COLS = ["Column 1", "Column 2", "Column 3"];
const EMPTY_ROWS = Array.from({ length: 12 }, () => ["", "", ""]);

export function App() {
  const [columns, setColumns] = useState<string[]>(EMPTY_COLS);
  const [rows, setRows] = useState<string[][]>(EMPTY_ROWS);
  const [filterUndo, setFilterUndo] = useState<string[][] | null>(null);
  const [datasetName, setDatasetName] = useState("Untitled workspace");
  const [datasetSlug, setDatasetSlug] = useState<string | undefined>();
  const [parkedTables, setParkedTables] = useState<Array<{ columns: string[]; rows: string[][]; datasetName: string; datasetSlug?: string }>>([]);
  const [catalogOpen, setCatalogOpen] = useState(() => readUrlState().catalog === true);
  const [manifest, setManifest] = useState<ManifestEntry[]>([]);
  const [status, setStatus] = useState("Ready. Open a course dataset or import a CSV.");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (!openMenu) return;
    const place = () => {
      const menu = document.getElementById(`menu-${openMenu}`);
      if (!menu) return;
      menu.style.position = "absolute";
      menu.style.left = "0px";
      menu.style.right = "auto";
      menu.style.top = "calc(100% + 4px)";
      menu.style.bottom = "auto";
      menu.style.maxHeight = "";
      menu.style.maxWidth = "";
      const view = window.visualViewport;
      const leftEdge = view?.offsetLeft ?? 0;
      const topEdge = view?.offsetTop ?? 0;
      const rightEdge = leftEdge + (view?.width ?? window.innerWidth);
      const bottomEdge = topEdge + (view?.height ?? window.innerHeight);
      menu.style.maxWidth = `${Math.max(160, rightEdge - leftEdge - 16)}px`;
      const rect = menu.getBoundingClientRect();
      if (rect.right > rightEdge - 8) {
        menu.style.left = "auto";
        menu.style.right = "0px";
      }
      const placed = menu.getBoundingClientRect();
      if (placed.left < leftEdge + 8 || placed.right > rightEdge - 8) {
        menu.style.position = "fixed";
        menu.style.right = "auto";
        menu.style.left = `${Math.max(leftEdge + 8, Math.min(placed.left, rightEdge - placed.width - 8))}px`;
        menu.style.top = `${Math.min(placed.top, bottomEdge - Math.min(placed.height, bottomEdge - topEdge - 16) - 8)}px`;
      }
      const again = menu.getBoundingClientRect();
      if (again.bottom > bottomEdge - 8 && again.top > (bottomEdge - topEdge) / 2) {
        menu.style.top = "auto";
        menu.style.bottom = "calc(100% + 4px)";
      }
      const finalRect = menu.getBoundingClientRect();
      const room = Math.max(120, bottomEdge - finalRect.top - 8);
      if (finalRect.height > room) menu.style.maxHeight = `${room}px`;
      menu.style.overflowY = "auto";
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
    };
  }, [openMenu]);
  const [dialog, setDialog] = useState<MenuItem | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [mobileTab, setMobileTab] = useState<"data" | "analyze" | "results">("data");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>({ kind: "empty" });
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [surveyTab, setSurveyTab] = useState<"build" | "take" | "merge">("build");
  const [hostedSurvey, setHostedSurvey] = useState<SurveyDefinition | null>(null);
  const [inferenceProc, setInferenceProc] = useState<InferenceProc | null>(null);
  const [sampleSizeOpen, setSampleSizeOpen] = useState(false);
  const [featureLoadError, setFeatureLoadError] = useState<string | null>(null);
  const sampleSizeUi = useFeature(sampleSizeOpen, "sample-size", () => import("./ui/SampleSizeDialog"), () => {
    setSampleSizeOpen(false);
    setFeatureLoadError("Sample Size and Margin of Error could not be opened. Choose it again.");
  });
  const [inferenceEdit, setInferenceEdit] = useState<import("./ui/InferencePanel").InferenceRecipe | null>(null);
  const [editingInference, setEditingInference] = useState(false);
  const [inferenceCard, setInferenceCard] = useState<InferenceCard | null>(null);
  const [recipes, setRecipes] = useState<AnalysisRecipe[]>([]);
  const [probProc, setProbProc] = useState<ProbProc | null>(null);
  const [hubOpen, setHubOpen] = useState(false);
  const [outlierOpen, setOutlierOpen] = useState(false);
  const [simKind, setSimKind] = useState<SimKind | null>(null);
  const [lastSim, setLastSim] = useState<SimulatorRequest | null>(null);
  const simRand = useRef<(() => number) | null>(null);
  const simSeed = useRef<number | null>(null);
  const simColumns = useRef<string[]>([]);
  const [transformOpen, setTransformOpen] = useState(false);
  const embed = readUrlState().embed === true;
  const [language, setLanguage] = useState<Language>(() => readLanguage());
  const [theme, setTheme] = useState<ThemeName>(() => readTheme());
  const [rowDensity, setRowDensity] = useState<"comfortable" | "compact">("compact");
  const [spanish, setSpanish] = useState<typeof import("./i18n/es") | null>(null);
  const [bannerHidden, setBannerHidden] = useState(false);
  const [displayDigits, setDisplayDigits] = useState(4);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [exportFallback, setExportFallback] = useState<{ name: string; text: string; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasFileRef = useRef<HTMLInputElement>(null);
  const [cleanedCsv, setCleanedCsv] = useState<string | null>(null);
  const [canvasReview, setCanvasReview] = useState<CanvasImportResult | null>(null);
  const inferenceUi = useFeature(Boolean(inferenceProc || inferenceCard), "inference", () => import("./ui/InferencePanel"), () => {
    setInferenceProc(null);
    setFeatureLoadError("The inference dialog could not be opened. Choose it again.");
  });
  const probabilityUi = useFeature(Boolean(probProc), "probability", () => import("./ui/ProbabilityPanel"), () => {
    setProbProc(null);
    setActiveView({ kind: "empty" });
    setFeatureLoadError("The probability calculator could not be opened. Choose it again.");
  });
  const hubUi = useFeature(hubOpen, "simulate-hub", () => import("./ui/SimulateHub"), () => {
    setHubOpen(false);
    setActiveView({ kind: "empty" });
    setFeatureLoadError("The simulations hub could not be opened. Choose it again.");
  });
  const outlierUi = useFeature(outlierOpen, "outlier-sim", () => import("./ui/OutlierSim"), () => {
    setOutlierOpen(false);
    setActiveView({ kind: "empty" });
    setFeatureLoadError("The outlier demo could not be opened. Choose it again.");
  });
  const surveyUi = useFeature(surveyOpen, "survey", () => import("./ui/SurveyPanel"), () => {
    setSurveyOpen(false);
    setActiveView({ kind: "empty" });
    setFeatureLoadError("The survey tools could not be opened. Choose them again.");
  });
  const helpUi = useFeature(Boolean(helpTopic), "help", () => import("./ui/HelpPages"), () => {
    setHelpTopic(null);
    setFeatureLoadError("The help page could not be opened. Choose it again.");
  });
  const canvasUi = useFeature(Boolean(canvasReview), "canvas-review", () => import("./ui/CanvasImportReview"), () => {
    setCanvasReview(null);
    setFeatureLoadError("The Canvas survey review could not be opened. Import the file again.");
  });
  const simulatorUi = useFeature(Boolean(simKind), "simulator-dialog", () => import("./ui/SimulatorDialog"), () => {
    setSimKind(null);
    setFeatureLoadError("The simulation dialog could not be opened. Choose it again.");
  });
  const transformUi = useFeature(transformOpen, "transform", () => import("./ui/TransformPanel"), () => {
    setTransformOpen(false);
    setFeatureLoadError("Transform and Generate could not be opened. Choose it again.");
  });
  const [canvasSurveyActive, setCanvasSurveyActive] = useState(false);
  const [canvasStricter, setCanvasStricter] = useState(false);
  const [canvasShareOk, setCanvasShareOk] = useState(false);
  const [canvasSharePrompt, setCanvasSharePrompt] = useState(false);
  const projectRef = useRef<HTMLInputElement>(null);
  const restored = useRef(false);
  const menuButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuCloseTimer = useRef<number | null>(null);
  const menuPointer = useRef({ x: 0, y: 0 });
  const menuKeyboard = useRef(false);
  const openMenuRef = useRef<string | null>(null);
  openMenuRef.current = openMenu;

  const cancelMenuClose = () => {
    if (menuCloseTimer.current !== null) {
      window.clearTimeout(menuCloseTimer.current);
      menuCloseTimer.current = null;
    }
  };

  const menuHasKeyboardFocus = () => {
    const active = document.activeElement;
    return !!active?.closest(".menu-bar");
  };

  const pointInMenuGrace = (x: number, y: number) => {
    const id = openMenuRef.current;
    if (!id) return false;
    const menu = document.getElementById(`menu-${id}`);
    const trigger = menuButtonRefs.current[id];
    if (!menu || !trigger) return false;
    const box = menu.getBoundingClientRect();
    const pad = 8;
    if (x >= box.left - pad && x <= box.right + pad && y >= box.top - pad && y <= box.bottom + pad) return true;
    const start = menuPointer.current;
    const corners = [
      { x: box.left, y: box.top },
      { x: box.right, y: box.top },
      { x: box.left, y: box.bottom },
      { x: box.right, y: box.bottom },
    ];
    const sign = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
    const inside = (p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }) => {
      const d1 = sign(p, a, b);
      const d2 = sign(p, b, c);
      const d3 = sign(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const point = { x, y };
    return corners.some((corner, index) => inside(point, start, corner, corners[(index + 1) % corners.length]!));
  };

  const scheduleMenuClose = () => {
    cancelMenuClose();
    menuCloseTimer.current = window.setTimeout(() => {
      menuCloseTimer.current = null;
      if (menuKeyboard.current && menuHasKeyboardFocus()) return;
      setOpenMenu(null);
    }, 400);
  };

  useEffect(() => {
    if (!openMenu) {
      cancelMenuClose();
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (target as HTMLElement).closest?.(".menu-bar")) return;
      setOpenMenu(null);
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (target && (target as HTMLElement).closest?.(".menu-bar")) return;
      setOpenMenu(null);
    };
    const onPointerMove = (event: PointerEvent) => {
      const id = openMenuRef.current;
      if (!id) return;
      const over = (event.target as HTMLElement | null)?.closest?.(".menu-bar");
      if (over) {
        menuPointer.current = { x: event.clientX, y: event.clientY };
        cancelMenuClose();
        return;
      }
      if (pointInMenuGrace(event.clientX, event.clientY)) {
        cancelMenuClose();
        return;
      }
      if (menuKeyboard.current && menuHasKeyboardFocus()) return;
      if (menuCloseTimer.current === null) scheduleMenuClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("pointermove", onPointerMove);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("pointermove", onPointerMove);
      cancelMenuClose();
    };
  }, [openMenu]);
  const dialogReturnFocus = useRef<HTMLElement | null>(null);
  const loadStarted = useRef(performance.now());

  const announce = (message: string) => {
    const next = statusSpeech(t(message));
    if (!next) return;
    setStatus(next);
  };
  const saveExport = async (name: string, text: string, mime: string, ok: string, cancelled: string) => {
    try {
      await saveTextFile(name, text, mime);
      announce(ok);
    } catch (err) {
      if (err instanceof DownloadBlockedError) {
        setExportFallback({ name: err.fileName, text: err.text, message: err.message });
        announce(err.message);
        return;
      }
      announce(cancelled);
    }
  };
  const restoreFocus = () => {
    const target = dialogReturnFocus.current;
    window.setTimeout(() => target?.focus(), 0);
  };
  const [resultsFocusTicket, setResultsFocusTicket] = useState(0);
  const focusResults = () => setResultsFocusTicket((ticket) => ticket + 1);
  useLayoutEffect(() => {
    if (!resultsFocusTicket) return;
    document.getElementById("results-h")?.focus();
  }, [resultsFocusTicket]);
  const announceAfterDialog = (message: string) => {
    // Announce after the modal closes so the status change is not lost with the dialog.
    window.setTimeout(() => announce(message), 0);
  };

  useEffect(() => {
    fetch(assetUrl("datasets/manifest.json"))
      .then((r) => r.json())
      .then((m: { datasets: ManifestEntry[] }) => setManifest(m.datasets))
      .catch(() => announce("Course dataset list could not be loaded."));
  }, []);

  useEffect(() => {
    const surveySlug = new URLSearchParams(window.location.search).get("survey");
    if (surveySlug) {
      void fetch(assetUrl(`surveys/${encodeURIComponent(surveySlug)}.bw-survey.json`))
        .then((r) => {
          if (!r.ok) throw new Error("missing");
          return r.json();
        })
        .then(async (raw) => {
          const survey = await loadFeature("survey-def", () => import("./survey/survey"));
          const def = survey.validateDefinition(raw);
          setHostedSurvey(def);
          setSurveyTab("take");
          claimPanel({ kind: "survey" });
          setResult({ kind: "notice", title: def.title, message: "Survey" });
          setMobileTab("results");
          announce(`Opened survey ${def.title}.`);
        })
        .catch(() => {
          setLoadError(`No survey is published as “${surveySlug}”.`);
          announce(`No survey is published as ${surveySlug}.`);
        });
    }
    const hash = window.location.hash.startsWith("#state=") ? window.location.hash.slice(7) : "";
    if (hash) {
      void decodeShareState(hash).then((table) => {
        setColumns(table.columns);
        setRows(table.rows);
        setDatasetName("Shared table");
        setDatasetSlug(undefined);
        announce(`Loaded a shared table: ${tableSizeLabel(table.rows.length, table.columns.length)}. Do not share personal information in a link.`);
      }).catch(() => {
        setLoadError("The share link could not be read.");
        announce("The share link could not be read.");
      });
      return;
    }
    const state = readUrlState();
    if (state.catalog) {
      setCatalogOpen(true);
      announce("Dataset catalog.");
      return;
    }
    if (state.data?.startsWith("v1.")) {
      void parseVersionedData(state.data).then((table) => {
        if (!table) return;
        setColumns(table.columns);
        setRows(table.rows);
        setDatasetName("Inline data");
        announce(`Loaded inline data: ${tableSizeLabel(table.rows.length, table.columns.length)}.`);
        if (state.proc) openProc(state.proc, table.columns, state.x, state.y);
      }).catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "The data link could not be read.";
        setLoadError(message);
        announce(message);
      });
      return;
    }
    const inline = parseInlineData(state);
    if (inline) {
      setColumns(inline.columns);
      setRows(inline.rows);
      setDatasetName("Inline data");
      announce(`Loaded inline data: ${tableSizeLabel(inline.rows.length, inline.columns.length)}.`);
      if (state.proc) openProc(state.proc, inline.columns, state.x, state.y);
      return;
    }
    const dataId = state.data && isDatasetId(state.data) ? state.data : state.dataset;
    if (dataId) {
      void loadDataset(dataId, state.proc, state.x, state.y);
      return;
    }
    if (!surveySlug && !restored.current) {
      restored.current = true;
      void loadWorkspace().then((saved) => {
        if (!saved || saved.rows.length === 0) return;
        const tables = saved.tables?.length ? saved.tables : [{ columns: saved.columns, rows: saved.rows, datasetName: saved.datasetName }];
        const active = Math.min(Math.max(saved.activeTable ?? 0, 0), tables.length - 1);
        const current = tables[active] ?? tables[0];
        if (!current) return;
        setColumns(current.columns);
        setRows(current.rows);
        setDatasetName(current.datasetName || "Restored workspace");
        setDatasetSlug(current.datasetSlug);
        setParkedTables(tables.filter((_, index) => index !== active));
        announce(`Restored the auto-saved workspace: ${saved.rows.length} rows.`);
      }).catch(() => undefined);
    }
    void storageAvailable().then((ok) => {
      if (!ok) announce("Auto-save is unavailable in this browser or embedded page. The app still works. Open Bell and Whisker in a new tab if you need the browser to remember this workspace.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest.length]);

  useEffect(() => {
    const untitled = datasetName === "Untitled workspace";
    const place = untitled ? "" : datasetName;
    let lead = "";
    if (activeView.kind === "analysis" && inferenceCard) lead = `${inferenceCard.title} results`;
    else if (activeView.kind === "probability") lead = `${result?.title ?? "Probability"} results`;
    else if (activeView.kind === "analysis" && result && result.kind !== "notice") lead = `${result.title} results`;
    else if (activeView.kind === "survey") lead = "Survey";
    else if (activeView.kind === "hub") lead = "Simulations Hub";
    else if (result?.kind === "notice" && result.title) lead = result.title;
    document.title = [lead, place, "Bell and Whisker"].filter(Boolean).join(" – ");
  }, [datasetName, result, inferenceCard, activeView]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const tables = [...parkedTables, { columns, rows, datasetName, datasetSlug }];
      void saveWorkspace({
        columns,
        rows,
        datasetName,
        savedAt: new Date().toISOString(),
        tables,
        activeTable: tables.length - 1,
      }).catch(() => undefined);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [columns, rows, datasetName, datasetSlug, parkedTables]);

  useEffect(() => {
    document.body.classList.toggle("embed", embed);
    return () => {
      document.body.classList.remove("embed");
    };
  }, [embed]);

  useEffect(() => {
    if (!embed) return;
    document.title = datasetName && datasetName !== "Untitled workspace"
      ? `${datasetName} – Bell and Whisker`
      : "Bell and Whisker";
  }, [embed, datasetName]);

  useEffect(() => {
    applyTheme(theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    applyDocumentLanguage(language);
    saveLanguage(language);
    if (language !== "es") {
      setSpanish(null);
      setSpanishModule(null);
      return;
    }
    let cancelled = false;
    void import("./i18n/es").then((mod) => {
      if (!cancelled) {
        setSpanishModule(mod);
        setSpanish(mod);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [language]);

  const tx = (text: string) => (language === "es" && spanish ? spanish.translate(text) : text);

  useEffect(() => {
    if (language === "es" && spanish) setStatus((current) => statusSpeech(spanish.translate(current)));
  }, [language, spanish]);

  useEffect(() => {
    const onUpdate = () => setUpdateReady(true);
    window.addEventListener("bw-update", onUpdate);
    return () => window.removeEventListener("bw-update", onUpdate);
  }, []);

  function currentAnalysisRecipe(): AnalysisRecipe | null {
    if (recipes.length > 0) return recipes[recipes.length - 1] ?? null;
    if (inferenceCard?.recipe) return { id: inferenceCard.recipe.proc, options: { ...inferenceCard.recipe } };
    if (result && result.kind !== "notice") return { id: result.kind, options: recipeOptions(result) };
    return null;
  }

  async function applySharedRecipe(token: string, cols: string[], dataRows: string[][]) {
    const shared = decodeAnalysisLink(token);
    if (!shared) {
      announce("The analysis link could not be read.");
      return;
    }
    const recipe = shared.recipes[0]!;
    const missing = missingRecipeColumn(recipe, cols);
    if (missing) {
      announce(`The analysis link names column ${missing}, which is not in this data.`);
      return;
    }
    try {
      if (recipe.options.proc) {
        const inference = await loadFeature("inference", () => import("./ui/InferencePanel"));
        const card = inference.computeInference(inferenceRecipeFromOptions(recipe.options), cols, dataRows, cols.filter((name) => collectNumeric(columnCells(name, cols, dataRows)).n > 0));
        claimPanel({ kind: "analysis" });
        setInferenceCard({ ...card, recipe: inferenceRecipeFromOptions(recipe.options) });
        setResult({ kind: "notice", title: card.title, message: card.title });
      } else {
        claimPanel({ kind: "analysis" });
        setInferenceCard(null);
        setResult({
          kind: recipe.id as ResultState["kind"],
          title: procTitle(recipe.id),
          column: stringOption(recipe.options.column),
          x: stringOption(recipe.options.x),
          y: stringOption(recipe.options.y),
          group: stringOption(recipe.options.group),
          markMean: recipe.options.markMean === true,
          markMedian: recipe.options.markMedian === true,
          where: decodeWhere(stringOption(recipe.options.where)) ?? undefined,
          graphTitle: stringOption(recipe.options.graphTitle),
          graphX: stringOption(recipe.options.graphX),
          graphY: stringOption(recipe.options.graphY),
          predictX: stringOption(recipe.options.predictX),
        });
      }
      setRecipes([recipe]);
      setMobileTab("results");
      announce("Opened the analysis from the link.");
      focusResults();
    } catch (err) {
      announce(err instanceof Error ? err.message : "The analysis link could not be run.");
    }
  }

  function copyAnalysisLink() {
    const recipe = currentAnalysisRecipe();
    if (!recipe) {
      announce("Run an analysis before copying a link.");
      return;
    }
    const token = encodeAnalysisLink(recipe, datasetSlug);
    const url = publicPageUrl(`${datasetSlug ? `?dataset=${encodeURIComponent(datasetSlug)}&` : "?"}recipe=${token}`, "");
    if (!datasetSlug) {
      announce("This data is only on this device. The link names the analysis, but it does not include the local table. Open the same data before using the link.");
    }
    void navigator.clipboard.writeText(url).then(
      () => announce(datasetSlug ? "Copied a link to this analysis." : "Copied a link to this analysis. The local data is not in the link."),
      () => announce(url),
    );
  }

  function copyAnalysisSteps() {
    const recipe = currentAnalysisRecipe();
    if (!recipe) {
      announce("Run an analysis before copying the steps.");
      return;
    }
    const text = analysisSteps(recipe, datasetName);
    void navigator.clipboard.writeText(text).then(
      () => announce("Copied the analysis steps."),
      () => announce(text),
    );
  }

  function tableHasData(tableRows: string[][]): boolean {
    return tableRows.some((row) => row.some((cell) => cell.trim() !== ""));
  }

  function parkCurrentTable() {
    if (!tableHasData(rows)) return;
    setParkedTables((current) => [...current, { columns, rows, datasetName, datasetSlug }]);
  }

  function showTable(next: { columns: string[]; rows: string[][]; datasetName: string; datasetSlug?: string }, alongside: boolean) {
    if (alongside) parkCurrentTable();
    else setParkedTables([]);
    setColumns(next.columns);
    setRows(next.rows);
    setDatasetName(next.datasetName);
    setDatasetSlug(next.datasetSlug);
  }

  async function loadDataset(slug: string, proc?: string, x?: string, y?: string, alongside = false) {
    const entry = manifest.find((d) => d.slug === slug || d.aliases?.includes(slug));
    if (!entry) {
      if (manifest.length === 0) return;
      setLoadError(`No course dataset is named “${slug}”.`);
      announce(`No course dataset is named ${slug}.`);
      return;
    }
    if (entry.replacedBy) {
      const next = manifest.find((d) => d.slug === entry.replacedBy);
      const nextSlug = entry.replacedBy;
      const nextName = next?.name ?? nextSlug;
      const message = `This dataset was replaced. Open ${nextSlug}.`;
      setLoadError(null);
      setColumns(EMPTY_COLS);
      setRows(EMPTY_ROWS);
      setDatasetName("Untitled workspace");
      setDatasetSlug(undefined);
      setResult({
        kind: "notice",
        title: "Dataset replaced",
        message: `${message} ${nextName} is the replacement for ${entry.name}.`,
        replacedBy: nextSlug,
      });
      setMobileTab("results");
      announce(message);
      return;
    }
    if (!entry.file) {
      setLoadError(`No course dataset is named “${slug}”.`);
      announce(`No course dataset is named ${slug}.`);
      return;
    }
    const t0 = performance.now();
    try {
      const res = await fetch(assetUrl(`datasets/${entry.file}`));
      if (!res.ok) throw new Error(`Could not read ${entry.file}`);
      const text = await res.text();
      const table = tableFromText(text, { header: true });
      showTable({ columns: table.columns, rows: table.rows, datasetName: entry.name, datasetSlug: entry.slug }, alongside);
      setLoadError(null);
      setResult((prev) => (prev?.replacedBy ? null : prev));
      const ms = performance.now() - t0;
      announce(`Loaded ${entry.name}: ${tableSizeLabel(table.rows.length, table.columns.length)}.`);
      (window as unknown as { __bwPerf?: Record<string, number> }).__bwPerf = {
        loadMs: ms,
        rows: table.rows.length,
        startedAt: loadStarted.current,
      };
      if (proc) openProc(proc, table.columns, x, y, table.rows);
      const recipeToken = new URLSearchParams(window.location.search).get("recipe");
      if (recipeToken) void applySharedRecipe(recipeToken, table.columns, table.rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "The dataset could not be loaded.";
      setLoadError(msg);
      announce(msg);
    }
  }

  function openProc(proc: string, cols = columns, x?: string, y?: string, dataRows = rows) {
    claimPanel({ kind: "analysis" });
    setInferenceCard(null);
    const numeric = cols.filter((c) => collectNumeric(columnCells(c, cols, dataRows)).n > 0);
    const first = numeric[0] ?? cols[0];
    const second = numeric[1] ?? cols[1] ?? first;
    if (proc === "summary" || proc === "histogram" || proc === "boxplot" || proc === "dotplot" || proc === "frequency" || proc === "bar" || proc === "pie" || proc === "stem" || proc === "qq" || proc === "timeseries") {
      setResult({ kind: proc, title: procTitle(proc), column: x && cols.includes(x) ? x : first });
      setMobileTab("results");
      focusResults();
    } else if (proc === "scatter" || proc === "regression") {
      setResult({
        kind: proc,
        title: procTitle(proc),
        x: x && cols.includes(x) ? x : first,
        y: y && cols.includes(y) ? y : second,
      });
      setMobileTab("results");
      focusResults();
    } else if (proc === "contingency") {
      setResult({ kind: "contingency", title: "Contingency Table", x: cols[0], y: cols[1] ?? cols[0] });
      setMobileTab("results");
      focusResults();
    }
  }

  function claimPanel(view: ActiveView) {
    setActiveView(view);
    setProbProc(view.kind === "probability" ? view.proc : null);
    setSurveyOpen(view.kind === "survey");
    setHubOpen(view.kind === "hub");
    setOutlierOpen(view.kind === "outlier");
    if (view.kind !== "analysis") setInferenceCard(null);
  }

  function columnCells(name: string, cols = columns, dataRows = rows): string[] {
    const i = cols.indexOf(name);
    if (i < 0) return [];
    return dataRows.map((r) => r[i] ?? "");
  }

  function onMenuItem(item: MenuItem) {
    const menuId = MENUS.find((menu) => menu.items.some((entry) => entry.id === item.id))?.id;
    const opener = menuId ? menuButtonRefs.current[menuId] : null;
    dialogReturnFocus.current = opener;
    opener?.focus();
    setOpenMenu(null);
    if (item.proc !== "outlier") setOutlierOpen(false);
    if (item.sprint2) {
      claimPanel({ kind: "analysis" });
      setResult({
        kind: "notice",
        title: item.label,
        message: `${item.label} is scheduled for the next sprint. The statistical engine for this procedure is already in the app and covered by reference tests.`,
      });
      setMobileTab("results");
      announce(`${item.label} is scheduled for the next sprint.`);
      focusResults();
      return;
    }
    if (item.proc && ["normal", "t", "chisq", "f", "binomial", "custom"].includes(item.proc)) {
      setFeatureLoadError(null);
      claimPanel({ kind: "probability", proc: item.proc as ProbProc });
      setResult({ kind: "notice", title: item.label, message: item.label });
      setMobileTab("results");
      announce(`${item.label} calculator is open.`);
      focusResults();
      return;
    }
    if (item.proc === "coins" || item.proc === "dice" || item.proc === "cards") {
      setFeatureLoadError(null);
      setSimKind(item.proc);
      return;
    }
    if (item.proc === "outlier") {
      claimPanel({ kind: "outlier" });
      setResult({ kind: "notice", title: "Outlier Demo", message: "Outlier demo" });
      setMobileTab("results");
      announce("Outlier demo is open. Move the marked point and watch the mean, median, or fitted line.");
      focusResults();
      return;
    }
    if (item.proc === "hub") {
      claimPanel({ kind: "hub" });
      setResult({ kind: "notice", title: "Simulations Hub", message: "Hub" });
      setMobileTab("results");
      announce("Simulations hub is open.");
      focusResults();
      return;
    }
    if (item.proc === "transform") {
      setTransformOpen(true);
      return;
    }
    if (item.proc === "sample-size") {
      setSampleSizeOpen(true);
      return;
    }
    if (item.proc && ["one-prop", "two-prop", "one-mean", "two-means", "paired", "gof", "independence", "anova"].includes(item.proc)) {
      setSurveyOpen(false);
      setInferenceProc(item.proc as InferenceProc);
      setMobileTab("analyze");
      return;
    }
    if (item.proc === "survey") {
      setSurveyTab("build");
      claimPanel({ kind: "survey" });
      setResult({ kind: "notice", title: "Survey Builder & Merger (legacy)", message: "This builder is a legacy option. The recommended path is a Canvas survey." });
      setMobileTab("results");
      announce("Legacy survey builder, response form, and merger are open.");
      focusResults();
      return;
    }
    if (item.proc === "open-dataset") {
      setPickerOpen(true);
      return;
    }
    if (item.proc === "new-table") {
      showTable({ columns: EMPTY_COLS, rows: EMPTY_ROWS.map((row) => row.slice()), datasetName: "Untitled workspace" }, true);
      announce("Opened a new table. The previous table stays open.");
      return;
    }
    if (item.proc === "sampling-dist") {
      claimPanel({ kind: "analysis" });
      setResult({ kind: "sampling-dist", title: "Sampling Distribution", simP: "0.5", simN: "30", simRuns: "1000", simSeed: "1" });
      setMobileTab("results");
      announce("Sampling Distribution is open.");
      focusResults();
      return;
    }
    if (item.proc === "row-density") {
      const next = rowDensity === "comfortable" ? "compact" : "comfortable";
      setRowDensity(next);
      announce(next === "comfortable" ? "Grid density: comfortable, 44 pixel rows." : "Grid density: compact.");
      return;
    }
    if (item.proc === "import-csv") {
      fileRef.current?.click();
      return;
    }
    if (item.proc === "import-canvas-survey") {
      canvasFileRef.current?.click();
      return;
    }
    if (item.proc === "export-csv") {
      requestCanvasShare(() => { void saveExport("bell-and-whisker.csv", tableToCsv(columns, rows), "text/csv", "Exported CSV.", "CSV export was cancelled."); });
      return;
    }
    if (item.proc === "save-project") {
      const project = JSON.stringify({ format: "bw-project", schemaVersion: 2, datasetName, datasetSlug, columns, rows, recipes }, null, 2);
      requestCanvasShare(() => { void saveExport("bell-and-whisker.bwproj.json", project, "application/json", "Saved the project file.", "Project save was cancelled."); });
      return;
    }
    if (item.proc === "open-project") {
      projectRef.current?.click();
      return;
    }
    if (item.proc === "help-load" || item.proc === "help-save" || item.proc === "help-install") {
      setHelpTopic(item.proc === "help-save" ? "save" : item.proc === "help-install" ? "install" : "load");
      return;
    }
    if (item.proc === "copy-data") {
      requestCanvasShare(() => {
        void navigator.clipboard.writeText(tableToTsv(columns, rows)).then(
          () => announce("Copied the data table."),
          () => announce("Copy failed. Select the grid and use the browser copy command."),
        );
      });
      return;
    }
    if (item.proc === "paste-data") {
      announce("Click a grid cell, then paste with Control+V or Command+V.");
      return;
    }
    if (item.proc === "add-column") {
      const name = `Column ${columns.length + 1}`;
      const nextIndex = columns.length;
      setColumns([...columns, name]);
      setRows(rows.length ? rows.map((r) => [...r, ""]) : [[""]]);
      announce(`Added column ${name}.`);
      setMobileTab("data");
      requestAnimationFrame(() => {
        const cell = document.querySelector<HTMLElement>(`[data-r="0"][data-c="${nextIndex}"]`);
        cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
        cell?.focus();
      });
      return;
    }
    if (item.proc === "rename-column") {
      announce("Double-click a column header, or focus it and press Enter or F2, to rename it.");
      setMobileTab("data");
      return;
    }
    if (item.proc === "language") {
      setLanguage((current) => (current === "es" ? "en" : "es"));
      return;
    }
    if (item.proc === "share-link") {
      if (rows.length > 300) {
        announce("This table has more than 300 rows. Save a project file instead of a share link.");
        return;
      }
      requestCanvasShare(() => {
        void encodeShareState(columns, rows).then((token) => {
          const url = publicPageUrl("", `#state=${token}`);
          return navigator.clipboard.writeText(url).then(
            () => announce("Copied a shareable link. Do not include personal information."),
            () => announce(url),
          );
        });
      });
      return;
    }
    if (item.proc) {
      setDialog(item);
      setMobileTab("analyze");
    }
  }

  function gridIsBlank(): boolean {
    return rows.every((row) => row.every((cell) => cell.trim() === ""));
  }

  async function runSimulation(request: SimulatorRequest, append: boolean) {
    const sims = await loadFeature("trial-sims", () => import("./stats/trial-sims"));
    const seed = append && simSeed.current != null ? simSeed.current : sims.resolveSeed(request.seedText);
    if (!append || !simRand.current) {
      simRand.current = sims.seededRandom(seed);
      simSeed.current = seed;
    }
    const rand = simRand.current;
    const table = request.kind === "coins"
      ? sims.simulateCoins(request.coins!, rand)
      : request.kind === "dice"
        ? sims.simulateDice(request.dice!, rand)
        : sims.simulateCards(request.cards!, rand);
    const blank = gridIsBlank();
    let nextColumns = columns;
    let nextRows = rows;
    if (!append && blank) {
      nextColumns = table.columns;
      nextRows = table.rows;
      setDatasetName(request.kind === "coins" ? "Coin flips" : request.kind === "dice" ? "Dice rolls" : "Card draws");
      setDatasetSlug(undefined);
      simColumns.current = table.columns;
    } else if (!append) {
      const names = table.columns.map((name) => columns.includes(name) ? `${name}_sim` : name);
      nextColumns = [...columns, ...names];
      const height = Math.max(rows.length, table.rows.length);
      nextRows = Array.from({ length: height }, (_, index) => [
        ...(rows[index] ?? columns.map(() => "")),
        ...(table.rows[index] ?? names.map(() => "")),
      ]);
      simColumns.current = names;
    } else {
      const start = columns.indexOf(simColumns.current[0] ?? "");
      if (start < 0) throw new Error("Run the simulation once before Run Again.");
      nextRows = [...rows, ...table.rows.map((row) => {
        const full = columns.map(() => "");
        row.forEach((cell, index) => { full[start + index] = cell; });
        return full;
      })];
    }
    setColumns(nextColumns);
    setRows(nextRows);
    setLastSim(request);
    setRecipes((current) => [...current, { id: request.kind, options: simulatorRecipeOptions(request, seed) }]);
    claimPanel({ kind: "analysis" });
    const summary = simulationSummary(request, simColumns.current, nextColumns, nextRows, seed, table.rows.length, sims.diceSumProbability);
    setResult({ kind: "notice", title: request.kind === "coins" ? "Coin Flips" : request.kind === "dice" ? "Dice Rolls" : "Card Draws", message: summary.text });
    setMobileTab("results");
    if (append) announce(summary.spoken);
    focusResults();
    return summary.spoken;
  }

  async function onProject(file: File) {
    try {
      const parsed = parseProject(await file.text());
      setColumns(parsed.columns);
      setRows(parsed.rows);
      setDatasetName(parsed.datasetName || file.name);
      setDatasetSlug(parsed.datasetSlug);
      setLoadError(null);
      claimPanel({ kind: "empty" });
      if (parsed.schemaVersion !== 2 || parsed.recipes.length === 0) {
        setRecipes([]);
        setResult(null);
        setInferenceCard(null);
        announce(`Opened project ${file.name}: ${parsed.rows.length} rows.`);
        return;
      }
      const numeric = parsed.columns.filter((name) => parsed.rows.some((row) => Number.isFinite(Number(row[parsed.columns.indexOf(name)] ?? ""))));
      const restored: AnalysisRecipe[] = [];
      const skipped: string[] = [];
      let lastResult: ResultState | null = null;
      let lastCard: InferenceCard | null = null;
      for (const recipe of parsed.recipes) {
        const missing = missingRecipeColumn(recipe, parsed.columns);
        if (missing) {
          skipped.push(`${recipe.id} skipped because column ${missing} is missing.`);
          continue;
        }
        try {
          if (recipe.id === "coins" || recipe.id === "dice" || recipe.id === "cards") {
            const request = simulatorRequestFromRecipe(recipe);
            const needed = recipe.id === "coins" ? "heads" : recipe.id === "dice" ? "sum" : "card_1_suit";
            const simCols = parsed.columns.filter((name) => name === needed || name === `${needed}_sim` || name.startsWith(recipe.id === "coins" ? "coin_" : recipe.id === "dice" ? "die_" : "card_"));
            if (!parsed.columns.some((name) => name === needed || name === `${needed}_sim`)) {
              throw new Error(`column ${needed} is missing`);
            }
            const seed = typeof recipe.options.seed === "number" ? recipe.options.seed : 1;
            const sims = await loadFeature("trial-sims", () => import("./stats/trial-sims"));
            const summary = simulationSummary(request, simCols, parsed.columns, parsed.rows, seed, parsed.rows.length, sims.diceSumProbability);
            lastResult = { kind: "notice", title: recipe.id === "coins" ? "Coin Flips" : recipe.id === "dice" ? "Dice Rolls" : "Card Draws", message: summary.text };
            lastCard = null;
            setLastSim(request);
            simSeed.current = seed;
            simColumns.current = simCols;
          } else if (recipe.options.proc) {
            const inference = await loadFeature("inference", () => import("./ui/InferencePanel"));
            const restoredRecipe = inferenceRecipeFromOptions(recipe.options);
            lastCard = inference.computeInference(restoredRecipe, parsed.columns, parsed.rows, numeric);
            lastCard = { ...lastCard, recipe: restoredRecipe, conditions: inference.conditionsForRecipe(restoredRecipe, parsed.columns, parsed.rows, lastCard.method) };
            lastResult = null;
          } else {
            lastResult = {
              kind: recipe.id as ResultState["kind"],
              title: procTitle(recipe.id),
              column: stringOption(recipe.options.column),
              x: stringOption(recipe.options.x),
              y: stringOption(recipe.options.y),
              group: stringOption(recipe.options.group),
              stacked: recipe.options.stacked === true,
              binStart: numberOption(recipe.options.binStart),
              binWidth: numberOption(recipe.options.binWidth),
              histScale: recipe.options.histScale === "relative" || recipe.options.histScale === "density" ? recipe.options.histScale : undefined,
              markMean: recipe.options.markMean === true,
              graphTitle: stringOption(recipe.options.graphTitle),
              graphX: stringOption(recipe.options.graphX),
              graphY: stringOption(recipe.options.graphY),
              predictX: stringOption(recipe.options.predictX),
              markMedian: recipe.options.markMedian === true,
            };
            lastCard = null;
          }
          restored.push(recipe);
        } catch (err) {
          skipped.push(`${recipe.id} skipped because ${err instanceof Error ? err.message : "it could not be recomputed"}.`);
        }
      }
      setRecipes(restored);
      claimPanel({ kind: "analysis" });
      setInferenceCard(lastCard);
      setResult(lastCard ? { kind: "notice", title: lastCard.title, message: lastCard.title } : lastResult);
      setMobileTab("results");
      const skipText = skipped.length ? ` ${skipped.join(" ")}` : "";
      announce(`Project opened: ${restored.length} ${restored.length === 1 ? "analysis" : "analyses"} restored.${skipText}`);
      focusResults();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "The project could not be opened.";
      setLoadError(msg);
      announce(msg);
    }
  }

  function canvasShareFlags(): string[] {
    if (!canvasSurveyActive) return [];
    const categorical = columns.map((_, index) => rows.some((row) => {
      const cell = row[index] ?? "";
      return cell !== "" && !Number.isFinite(Number(cell));
    }));
    return kAnonymityFlags(columns, rows, categorical, canvasStricter);
  }

  function requestCanvasShare(action: () => void) {
    const flags = canvasShareFlags();
    if (flags.length === 0 || canvasShareOk) {
      action();
      return;
    }
    setCanvasSharePrompt(true);
    announce(`Privacy check: ${flags.length} categories have fewer than 5 responses. Merge them into Other, suppress them, or choose I understand, save anyway.`);
  }

  async function onCanvasSurvey(file: File) {
    try {
      const text = await file.text();
      const canvas = await loadFeature("canvas-analysis", () => import("./survey/canvas-analysis"));
      const imported = canvas.parseCanvasSurveyCsv(text);
      setLoadError(null);
      setSurveyOpen(false);
      setCanvasReview(imported);
      const flags = canvas.canvasPrivacyFlags(imported.columns, imported.rows);
      const identity = imported.identityWarnings.length === 0 ? "" : ` Identity check: ${imported.identityWarnings.join(" ")}`;
      announce(`${canvas.canvasImportSummary(imported)} Review the columns before opening. ${flags.length === 0 ? "Privacy check: every category has at least 5 responses." : `Privacy check: ${flags.length} categories have fewer than 5 responses. You can open the table now.`}${identity}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "The Canvas survey file could not be imported.";
      setLoadError(msg);
      announce(msg);
    }
  }

  async function onFile(file: File) {
    try {
      const text = await file.text();
      const canvas = await loadFeature("canvas-analysis", () => import("./survey/canvas-analysis"));
      if (canvas.isCanvasSurveyCsv(text)) {
        await onCanvasSurvey(file);
        return;
      }
      const table = tableFromText(text, { header: "auto" });
      showTable({ columns: table.columns, rows: table.rows, datasetName: file.name }, true);
      setLoadError(null);
      setCanvasSurveyActive(false);
      setCleanedCsv(null);
      announce(`Imported ${file.name}: ${tableSizeLabel(table.rows.length, table.columns.length)}. Header ${table.headerDetected ? "detected" : "not detected"}.`);
    } catch (err) {
      const msg = err instanceof CsvError ? err.message : "The CSV could not be imported.";
      setLoadError(msg);
      announce(msg);
    }
  }

  const numericColumns = useMemo(
    () => columns.filter((c) => collectNumeric(columnCells(c)).n > 0),
    // columnCells closes over rows
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, rows],
  );

  return (
    <>
      <a className="skip" href="#main">{tx("Skip to main content")}</a>
      {language === "es" && spanish && !TRANSLATION_REVIEWED && !bannerHidden && (
        <div className="note" role="status">
          <p>
            <span title={spanish.REVIEW_BANNER_EN} aria-describedby="spanish-review-en">{spanish.REVIEW_BANNER}</span>
          </p>
          <p id="spanish-review-en" className="sr-only" lang="en">{spanish.REVIEW_BANNER_EN}</p>
          <button type="button" className="secondary" onClick={() => setBannerHidden(true)}>Cerrar aviso</button>
        </div>
      )}
      {catalogOpen && (
        <section className="card catalog-card" aria-labelledby="catalog-h">
          <h2 id="catalog-h">{tx("Dataset catalog")}</h2>
          <p>{tx("Each permanent ID opens with ?data= and keeps the same name and columns.")}</p>
          <div className="tablewrap">
            <table>
              <caption>{tx("Course datasets")}</caption>
              <thead>
                <tr>
                  <th>{tx("Permanent ID")}</th>
                  <th>{tx("Name")}</th>
                  <th>{tx("Columns")}</th>
                </tr>
              </thead>
              <tbody>
                {manifest.filter((entry) => !entry.benchmark && !entry.replacedBy).map((entry) => (
                  <tr key={entry.slug}>
                    <td><a href={`?data=${encodeURIComponent(entry.slug)}`}>{entry.slug}</a></td>
                    <td><Data>{entry.name}</Data></td>
                    <td>{entry.columns.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <header className="app-header">
        <div className="brand">
          <img className="brand-mark" src={assetUrl("icon.svg")} alt="" aria-hidden="true" width={36} height={36} />
          <div>
            <h1><span lang="en">Bell and Whisker</span></h1>
            <p className="eyebrow">{tx("Introduction to Statistics")}</p>
          </div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="secondary theme-toggle"
            aria-label={tx(theme === "club" ? "Theme: Club" : "Theme: Office")}
            onClick={() => setTheme((current) => (current === "club" ? "office" : "club"))}
          >
            <span className="theme-icon" aria-hidden="true">{theme === "club" ? "◐" : "◑"}</span>
            <span className="theme-label">{tx(theme === "club" ? "Theme: Club" : "Theme: Office")}</span>
          </button>
        </div>
        <nav
          className="menu-bar"
          aria-label={tx("Main task menus")}
          onPointerLeave={() => {
            if (!openMenu) return;
            if (menuKeyboard.current && menuHasKeyboardFocus()) return;
            scheduleMenuClose();
          }}
          onPointerEnter={() => cancelMenuClose()}
        >
          {MENUS.map((menu, menuIndex) => (
            <div
              key={menu.id}
              className="menu-wrap"
              onPointerEnter={() => {
                cancelMenuClose();
                if (openMenu && openMenu !== menu.id) {
                  menuKeyboard.current = false;
                  setOpenMenu(menu.id);
                }
              }}
            >
              <button
                type="button"
                ref={(el) => { menuButtonRefs.current[menu.id] = el; }}
                aria-haspopup="true"
                aria-expanded={openMenu === menu.id}
                aria-controls={`menu-${menu.id}`}
                className={openMenu === menu.id ? "current" : undefined}
                onClick={() => {
                  menuKeyboard.current = false;
                  setOpenMenu((cur) => (cur === menu.id ? null : menu.id));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOpenMenu(null);
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    menuKeyboard.current = true;
                    setOpenMenu(menu.id);
                    requestAnimationFrame(() => {
                      document.querySelector<HTMLButtonElement>(`#menu-${menu.id} button`)?.focus();
                    });
                  } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    const next = MENUS[(menuIndex + (e.key === "ArrowRight" ? 1 : MENUS.length - 1)) % MENUS.length]!;
                    menuButtonRefs.current[next.id]?.focus();
                    if (openMenu) {
                      menuKeyboard.current = true;
                      setOpenMenu(next.id);
                      requestAnimationFrame(() => {
                        document.querySelector<HTMLButtonElement>(`#menu-${next.id} button`)?.focus();
                      });
                    }
                  }
                }}
              >
                {tx(menu.label)}
              </button>
              {openMenu === menu.id && (
                <ul
                  id={`menu-${menu.id}`}
                  className="menu-list"
                  role="menu"
                  aria-label={tx(menu.label)}
                  onKeyDown={(e) => {
                    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
                    const index = items.indexOf(document.activeElement as HTMLButtonElement);
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setOpenMenu(null);
                      menuButtonRefs.current[menu.id]?.focus();
                    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                      e.preventDefault();
                      const next = MENUS[(menuIndex + (e.key === "ArrowRight" ? 1 : MENUS.length - 1)) % MENUS.length]!;
                      menuKeyboard.current = true;
                      setOpenMenu(next.id);
                      requestAnimationFrame(() => {
                        document.querySelector<HTMLButtonElement>(`#menu-${next.id} button`)?.focus();
                      });
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      items[(index + 1) % items.length]?.focus();
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      items[(index - 1 + items.length) % items.length]?.focus();
                    } else if (e.key === "Home") {
                      e.preventDefault();
                      items[0]?.focus();
                    } else if (e.key === "End") {
                      e.preventDefault();
                      items[items.length - 1]?.focus();
                    }
                  }}
                >
                  {(menu.groups ?? [{ label: "", items: menu.items }]).map((group) => (
                    <li key={group.label || menu.id} role={group.label ? "group" : "none"} aria-label={group.label ? tx(group.label) : undefined} className={group.label ? "menu-group" : undefined}>
                      {group.label && <div className="menu-group-label">{tx(group.label)}</div>}
                      <ul role="none">
                        {group.items.map((item) => (
                          <li key={item.id} role="none">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => onMenuItem(item)}
                            >
                              {tx(item.id === "language" && language === "es" ? "English mode" : item.id === "row-density" && rowDensity === "comfortable" ? "Compact rows" : item.label)}
                              {item.sprint2 ? <span className="soon"> · next sprint</span> : null}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>
      </header>

      <div className="mobile-tabs" role="tablist" aria-label={tx("Workbench sections")}>
        {(["data", "analyze", "results"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={mobileTab === tab}
            onClick={() => setMobileTab(tab)}
          >
            {tx(tab === "data" ? "Data" : tab === "analyze" ? "Analyze" : "Results")}
          </button>
        ))}
      </div>

      <main id="main" className="layout-a">
        <section
        className={`card pane-data${mobileTab === "data" ? " show" : ""}`}
        aria-labelledby="data-h"
        onDragOver={(event) => { event.preventDefault(); }}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files?.[0];
          if (file) void onFile(file);
        }}
      >
          <div className="card-head">
            <h2 id="data-h">{tx("Dataset:")} <Data>{datasetName}</Data></h2>
            <span className="pill">{tx(tableSizeLabel(rows.length, columns.length))}</span>
          </div>
          {parkedTables.length > 0 && (
            <div className="field">
              <label htmlFor="open-table">{tx("Open table")}</label>
              <select
                id="open-table"
                value="current"
                onChange={(e) => {
                  const index = Number(e.target.value);
                  const next = parkedTables[index];
                  if (!next) return;
                  const current = { columns, rows, datasetName, datasetSlug };
                  setParkedTables((tables) => [...tables.filter((_, i) => i !== index), current]);
                  setColumns(next.columns);
                  setRows(next.rows);
                  setDatasetName(next.datasetName);
                  setDatasetSlug(next.datasetSlug);
                  announce(`Switched to ${next.datasetName}.`);
                }}
              >
                <option value="current">{datasetName}</option>
                {parkedTables.map((table, index) => <option key={`${table.datasetName}-${index}`} value={index}>{table.datasetName}</option>)}
              </select>
            </div>
          )}
          {canvasSurveyActive && canvasShareFlags().length > 0 && (
            <p className="alert" role="alert"><Phrase text="Privacy check: some categories have fewer than 5 responses. You can keep working here. Saving or sharing asks you to merge small categories into Other, suppress them, or confirm." /></p>
          )}
          {(cleanedCsv || (canvasSurveyActive && canvasShareFlags().length > 0) || (canvasSharePrompt && canvasShareFlags().length > 0 && !canvasShareOk)) && (
          <div className="btnrow">
            {cleanedCsv && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  requestCanvasShare(() => {
                    void saveExport("canvas-survey-cleaned.csv", tableToCsv(columns, rows), "text/csv", "Saved the cleaned survey CSV.", "The cleaned CSV save was cancelled.");
                  });
                }}
              >
                {tx("Save cleaned CSV")}
              </button>
            )}
            {canvasSurveyActive && canvasShareFlags().length > 0 && (
              <>
                <button type="button" className="secondary" onClick={() => {
                  const categorical = columns.map((_, index) => rows.some((row) => row[index] && !Number.isFinite(Number(row[index]))));
                  const next = mergeSmallCategories(columns, rows, categorical);
                  setRows(next);
                  setCleanedCsv(tableToCsv(columns, next));
                  setCanvasShareOk(false);
                  announce("Merged small categories into Other.");
                }}>{tx("Merge small categories into Other")}</button>
                <button type="button" className="secondary" onClick={() => {
                  const categorical = columns.map((_, index) => rows.some((row) => row[index] && !Number.isFinite(Number(row[index]))));
                  const next = suppressSmallCategories(columns, rows, categorical);
                  setRows(next);
                  setCleanedCsv(tableToCsv(columns, next));
                  setCanvasShareOk(false);
                  announce("Suppressed small categories.");
                }}>{tx("Suppress small categories")}</button>
              </>
            )}
            {canvasSharePrompt && canvasShareFlags().length > 0 && !canvasShareOk && (
              <button type="button" className="secondary" onClick={() => {
                setCanvasShareOk(true);
                setCanvasSharePrompt(false);
                announce("Confirmed. You can save or share this table. The privacy flag is still shown.");
              }}>I understand, save anyway</button>
            )}
          </div>
          )}
          <input
            ref={canvasFileRef}
            className="vh"
            type="file"
            accept=".csv,text/csv"
            aria-label={tx("Import Canvas survey results file")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onCanvasSurvey(f);
              e.target.value = "";
            }}
          />
          <input
            ref={fileRef}
            className="vh"
            type="file"
            accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
            aria-label={tx("Import CSV file")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
          <input
            ref={projectRef}
            className="vh"
            type="file"
            accept=".json,.bwproj.json,application/json"
            aria-label={tx("Open project file")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onProject(f);
              e.target.value = "";
            }}
          />
          {loadError && <p className="alert" role="alert"><Phrase text={loadError} /></p>}
          {result?.kind === "notice" && result.replacedBy && (
            <p className="note">
              <Phrase text={`This dataset was replaced. Open ${result.replacedBy}.`} />{" "}
              <a href={`?dataset=${encodeURIComponent(result.replacedBy)}`}>{tx(`Open ${result.replacedBy}`)}</a>
            </p>
          )}
          <DataGrid
            columns={columns}
            rows={rows}
            caption={tx(`${datasetName} data grid`)}
            density={rowDensity}
            onChange={(c, r) => { setColumns(c); setRows(r); setFilterUndo(null); setCanvasShareOk(false); }}
            onAnnounce={announce}
            leading={(
              <>
                <button type="button" className="secondary" onClick={(e) => { dialogReturnFocus.current = e.currentTarget; setPickerOpen(true); }}>{tx("Course sets")}</button>
                <button
                  type="button"
                  onClick={() => {
                    const col = numericColumns[0];
                    if (!col) {
                      announce("Load a numeric column before computing a summary.");
                      return;
                    }
                    const t0 = performance.now();
                    const sample = collectNumeric(columnCells(col));
                    summaryMeasures(sample);
                    histogramBins(sample.values);
                    const ms = performance.now() - t0;
                    const perf = (window as unknown as { __bwPerf?: Record<string, number> }).__bwPerf ?? {};
                    perf.summaryHistMs = ms;
                    (window as unknown as { __bwPerf?: Record<string, number> }).__bwPerf = perf;
                    claimPanel({ kind: "analysis" });
                    setInferenceCard(null);
                    setResult({ kind: "summary", title: "Summary Measures", column: col });
                    setMobileTab("results");
                    announce(`Summary and histogram for ${col} computed in ${formatPlaces(ms, 1)} ms.`);
                    focusResults();
                  }}
                >
                  {tx("Quick summary")}
                </button>
              </>
            )}
          />
          {filterUndo && (
            <p className="note">
              <Phrase text="Filter kept only the matching rows." />{" "}
              <button type="button" className="secondary" onClick={() => { setRows(filterUndo); setFilterUndo(null); announce("Filter undone. The previous rows are back."); }}>{tx("Undo filter")}</button>
            </p>
          )}
          {rows.every((row) => row.every((cell) => cell === "")) && <p className="drop-hint">{tx("Drop a CSV or Canvas survey file on the grid.")}</p>}
        </section>

        <section className={`card pane-results${mobileTab !== "data" ? " show" : ""}`} aria-labelledby="results-h">
          <div className="card-head">
            <h2 id="results-h" tabIndex={-1}>{tx(result?.title ?? "Analysis")}</h2>
          </div>
          <ResultsErrorBoundary resetKey={`${activeView.kind}:${activeView.kind === "probability" ? activeView.proc : ""}:${inferenceCard?.title ?? result?.title ?? ""}:${displayDigits}`}>
          {activeView.kind === "empty" && !result && (
            <div className="quick-start-card">
              <h3>{tx("Ready to analyze")}</h3>
              <p>{tx("Load a course dataset or paste data into the grid, then pick a procedure from the top menu.")}</p>
              <div className="quick-start">
                <button type="button" className="secondary" onClick={(e) => { dialogReturnFocus.current = e.currentTarget; setPickerOpen(true); }}>{tx("Open a course dataset")}</button>
                <button type="button" className="secondary" onClick={() => {
                  claimPanel({ kind: "probability", proc: "normal" });
                  setResult({ kind: "notice", title: "Normal Distribution", message: "Normal Distribution" });
                  setMobileTab("results");
                  announce("Normal Distribution calculator is open.");
                }}>{tx("Try Normal calculator")}</button>
                <button type="button" className="secondary" onClick={() => {
                  claimPanel({ kind: "outlier" });
                  setResult({ kind: "notice", title: "Outlier Demo", message: "Outlier demo" });
                  setMobileTab("results");
                  announce("Outlier demo is open. Move the marked point and watch the mean, median, or fitted line.");
                }}>{tx("Explore Outlier demo")}</button>
              </div>
            </div>
          )}
          {activeView.kind === "probability" && probabilityUi && <probabilityUi.ProbabilityPanel key={activeView.proc} proc={activeView.proc} digits={displayDigits} onDigits={setDisplayDigits} />}
          {activeView.kind === "hub" && hubUi && <hubUi.SimulateHub />}
          {activeView.kind === "outlier" && outlierUi && <outlierUi.OutlierSim />}
          {activeView.kind === "analysis" && inferenceCard && inferenceUi && (
            <>
              {inferenceCard.recipe?.where && decodeWhere(inferenceCard.recipe.where) && <p className="meta-line">{tx("Where")}: {describeWhere(decodeWhere(inferenceCard.recipe.where)!)}. {rowsMatching(columns, rows, decodeWhere(inferenceCard.recipe.where)).length} {tx("rows used")}. {tx("The table itself stays the same.")}</p>}
              <inferenceUi.InferenceResult card={inferenceCard} digits={displayDigits} onDigits={setDisplayDigits} onEdit={() => { setInferenceEdit(inferenceCard.recipe ?? null); setEditingInference(true); setInferenceProc(inferenceCard.recipe?.proc ?? null); }} />
            </>
          )}
          {activeView.kind === "survey" && surveyUi && (
            <surveyUi.SurveyPanel initialTab={surveyTab} hosted={hostedSurvey} onAnnounce={announce} />
          )}
          {activeView.kind === "analysis" && !inferenceCard && result?.kind === "notice" && (
            <div className="note">
              <p>{result.message}</p>
              {result.replacedBy && (
                <p>
                  <a href={`?dataset=${encodeURIComponent(result.replacedBy)}`}>{tx(`Open ${result.replacedBy}`)}</a>
                </p>
              )}
              {lastSim && (
                <button type="button" onClick={() => { void runSimulation(lastSim, true); }}>{tx("Run Again")}</button>
              )}
            </div>
          )}
          {activeView.kind === "analysis" && !inferenceCard && result && result.kind !== "notice" && (
            <>
            {result.where && <p className="meta-line">{tx("Where")}: {describeWhere(result.where)}. {rowsMatching(columns, rows, result.where).length} {tx("rows used")}. {tx("The table itself stays the same.")}</p>}
            <ChartActionsContext.Provider value={(
              <>
                <button type="button" className="secondary" onClick={copyAnalysisLink}>{tx("Copy link to this analysis")}</button>
                <button type="button" className="secondary" onClick={copyAnalysisSteps}>{tx("Copy steps")}</button>
              </>
            )}>
            <ResultView
              result={result}
              columns={columns}
              rows={rowsMatching(columns, rows, result.where)}
              numericColumns={numericColumns}
              digits={displayDigits}
              protectSmallCells={canvasSurveyActive}
              onDigits={setDisplayDigits}
              onChange={(next) => {
                setResult(next);
                setRecipes((current) => {
                  if (current.length === 0) return current;
                  const last = current[current.length - 1];
                  if (last.id !== next.kind) return current;
                  return [...current.slice(0, -1), { id: next.kind, options: recipeOptions(next) }];
                });
              }}
            />
            </ChartActionsContext.Provider>
            </>
          )}
          {activeView.kind === "analysis" && (inferenceCard || (result && result.kind !== "notice" && !["histogram", "boxplot", "dotplot", "bar", "pie", "scatter", "regression", "qq", "timeseries"].includes(result.kind))) && (
            <div className="btnrow">
              <button type="button" className="secondary" onClick={copyAnalysisLink}>{tx("Copy link to this analysis")}</button>
              <button type="button" className="secondary" onClick={copyAnalysisSteps}>{tx("Copy steps")}</button>
            </div>
          )}
          </ResultsErrorBoundary>
        </section>
      </main>

      {updateReady && (
        <div className="note" role="status">
          New version ready.{" "}
          <button type="button" onClick={() => window.location.reload()}><Phrase text="Reload" /></button>
        </div>
      )}

      <div className="live" role="status" aria-live="polite">{status}</div>
      {featureLoadError && <p className="alert" role="alert">{tx(featureLoadError)}</p>}

      <footer className="site">
        <p>Code MIT · Documentation and course data CC BY 4.0 · Student data stays in this browser.</p>
        <p><Phrase text="Privacy: this app collects no accounts, analytics, or cookies. Survey responses are identifiable to the instructor in Canvas. Before a class dataset is shared, names and Canvas IDs are removed and rare answer combinations are grouped or suppressed." /></p>
      </footer>

      {canvasReview && canvasUi && (
        <canvasUi.CanvasImportReview
          initial={canvasReview}
          returnFocus={dialogReturnFocus.current}
          onAnnounce={announce}
          onCancel={() => { setCanvasReview(null); restoreFocus(); }}
          onSave={(csv) => {
            setCleanedCsv(csv);
            void saveExport("canvas-survey-cleaned.csv", csv, "text/csv", "Saved the cleaned survey CSV.", "The cleaned CSV save was cancelled.");
          }}
            onOpen={(nextColumns, nextRows, csv, stricter) => {
            setColumns(nextColumns);
            setRows(nextRows);
            setDatasetName("Canvas class survey");
            setDatasetSlug(undefined);
            setCleanedCsv(csv);
            setCanvasSurveyActive(true);
            setCanvasStricter(stricter);
            setCanvasShareOk(false);
            setCanvasSharePrompt(false);
            setCanvasReview(null);
            claimPanel({ kind: "empty" });
            setResult(null);
            const openedColumns = nextColumns.map((name, index) => ({
              name,
              type: nextRows.some((row) => {
                const cell = row[index] ?? "";
                return cell !== "" && !Number.isFinite(Number(cell));
              }) ? "choice" as const : "number" as const,
              sourceHeader: name,
            }));
            void loadFeature("canvas-analysis", () => import("./survey/canvas-analysis")).then((canvas) => {
              const flags = canvas.canvasPrivacyFlags(openedColumns, nextRows, stricter);
              announce(`Opened the cleaned Canvas survey: ${tableSizeLabel(nextRows.length, nextColumns.length)}. ${flags.length === 0 ? "Privacy check: every category has at least 5 responses." : `Privacy check: ${flags.length} categories have fewer than 5 responses.`}`);
            });
          }}
        />
      )}

      {exportFallback && (
        <ModalDialog labelledBy="export-blocked-h" returnFocus={dialogReturnFocus.current} onClose={() => { setExportFallback(null); restoreFocus(); }}>
          <h2 id="export-blocked-h">{tx("Download blocked")}</h2>
          <p className="alert" role="alert">{exportFallback.message}</p>
          <p><a href={window.location.href} target="_blank" rel="noreferrer">{tx("Open Bell and Whisker in a new tab")}</a></p>
          <div className="field">
            <label htmlFor="export-fallback-text">{tx(`File text for ${exportFallback.name}`)}</label>
            <textarea id="export-fallback-text" readOnly rows={8} value={exportFallback.text} />
          </div>
          <button type="button" onClick={() => { setExportFallback(null); restoreFocus(); }}>{tx("Close")}</button>
        </ModalDialog>
      )}

      {helpTopic && (
        <ModalDialog labelledBy="help-h" returnFocus={dialogReturnFocus.current} onClose={() => { setHelpTopic(null); restoreFocus(); }}>
          <h2 id="help-h">{tx(helpTopic === "save" ? "Help: Saving a File" : helpTopic === "install" ? "Help: Installing the App" : "Help: Loading a Data File")}</h2>
          {helpUi && <helpUi.HelpPage topic={helpTopic} />}
          <button type="button" onClick={() => { setHelpTopic(null); restoreFocus(); }}>{tx("Close")}</button>
        </ModalDialog>
      )}

      {pickerOpen && (
        <ModalDialog labelledBy="picker-h" returnFocus={dialogReturnFocus.current} onClose={() => { setPickerOpen(false); restoreFocus(); }}>
          <h2 id="picker-h">{tx("Open Course Dataset")}</h2>
          <p><a className="catalog-link" href="?catalog=1">{tx("Dataset catalog")}</a></p>
          <p className="scroll-cue" id="dataset-scroll-cue">{tx("Scroll the list to see every dataset.")}</p>
          <ul className="dataset-list" aria-describedby="dataset-scroll-cue">
            {manifest.filter((d) => !d.benchmark && !d.replacedBy).map((d) => (
              <li key={d.slug}>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setPickerOpen(false);
                    void loadDataset(d.slug, undefined, undefined, undefined, true);
                  }}
                >
                  <Data>{d.name}</Data> ({d.rows} <Phrase text="rows" />)
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setPickerOpen(false);
                  void loadDataset("nhts-trips-50k", undefined, undefined, undefined, true);
                }}
              >
                <Phrase text="NHTS household trips, 50,000-row benchmark" />
              </button>
            </li>
          </ul>
          <button type="button" onClick={() => { setPickerOpen(false); restoreFocus(); }}>{tx("Close")}</button>
        </ModalDialog>
      )}

      {sampleSizeOpen && sampleSizeUi && (
        <sampleSizeUi.SampleSizeDialog
          returnFocus={dialogReturnFocus.current}
          onClose={() => { setSampleSizeOpen(false); restoreFocus(); }}
          onAnnounce={announce}
        />
      )}

      {transformOpen && transformUi && (
        <transformUi.TransformPanel
          columns={columns}
          rows={rows}
          returnFocus={dialogReturnFocus.current}
          onClose={() => { setTransformOpen(false); restoreFocus(); }}
          onApply={(nextCols, nextRows, message) => {
            setFilterUndo(message.startsWith("Filtered to ") ? rows : null);
            setColumns(nextCols);
            setRows(nextRows);
            setTransformOpen(false);
            announce(message);
            restoreFocus();
          }}
        />
      )}

      {inferenceProc && inferenceUi && (
        <inferenceUi.InferenceDialog
          proc={inferenceProc}
          columns={columns}
          rows={rows}
          numericColumns={numericColumns}
          returnFocus={dialogReturnFocus.current}
          initial={inferenceEdit}
          onClose={() => { setInferenceProc(null); setInferenceEdit(null); setEditingInference(false); restoreFocus(); }}
          onResult={(card) => {
            focusResultsHeading();
            setInferenceProc(null);
            setInferenceEdit(null);
            claimPanel({ kind: "analysis" });
            setInferenceCard(card);
            if (card.recipe) {
              setRecipes((current) => editingInference && current.length > 0
                ? current.map((recipe, index) => index === current.length - 1 ? { id: card.recipe!.proc, options: { ...card.recipe } } : recipe)
                : [...current, { id: card.recipe!.proc, options: { ...card.recipe } }]);
            }
            setEditingInference(false);
            setResult({ kind: "notice", title: card.title, message: card.title });
            setMobileTab("results");
            announceAfterDialog(card.intervalOnly || card.recipe?.goal === "interval"
              ? `${card.title} confidence interval computed.`
              : `${card.title} computed. ${spokenMath(inferenceUi.inferenceDecision(card, displayDigits))}`);
            focusResults();
          }}
        />
      )}

      {simKind && simulatorUi && (
        <simulatorUi.SimulatorDialog
          kind={simKind}
          returnFocus={dialogReturnFocus.current}
          onClose={() => { setSimKind(null); restoreFocus(); }}
          onRun={(request) => {
            void runSimulation(request, false).then(
              (spoken) => {
                setSimKind(null);
                if (spoken) announceAfterDialog(spoken);
              },
              (err: unknown) => {
                announce(err instanceof Error ? err.message : "The simulation could not run.");
              },
            );
          }}
        />
      )}

      {dialog && (
        <ProcedureDialog
          returnFocus={dialogReturnFocus.current}
          item={dialog}
          columns={columns}
          numericColumns={numericColumns}
          onClose={() => { setDialog(null); restoreFocus(); }}
          onCompute={(next) => {
            focusResultsHeading();
            setDialog(null);
            claimPanel({ kind: "analysis" });
            setInferenceCard(null);
            setResult(next);
            setRecipes((current) => [...current, { id: next.kind, options: recipeOptions(next) }]);
            setMobileTab("results");
            announceAfterDialog(`${next.title} computed.`);
            focusResults();
          }}
        />
      )}
    </>
  );
}

function simulatorRecipeOptions(request: SimulatorRequest, seed: number): AnalysisRecipe["options"] {
  return {
    seed,
    seedText: request.seedText,
    coins: request.coins?.coins ?? null,
    trials: request.coins?.trials ?? request.dice?.trials ?? request.cards?.trials ?? null,
    pHeads: request.coins?.pHeads ?? null,
    includeProportion: request.coins?.includeProportion ?? false,
    dice: request.dice?.dice ?? null,
    sides: request.dice?.sides ?? null,
    includeExtremes: request.dice?.includeExtremes ?? false,
    cards: request.cards?.cards ?? null,
    replace: request.cards?.replace ?? false,
  };
}

function simulatorRequestFromRecipe(recipe: AnalysisRecipe): SimulatorRequest {
  const trials = typeof recipe.options.trials === "number" ? recipe.options.trials : 1;
  const seedText = typeof recipe.options.seedText === "string" ? recipe.options.seedText : String(recipe.options.seed ?? "");
  if (recipe.id === "coins") {
    return {
      kind: "coins",
      seedText,
      coins: {
        coins: typeof recipe.options.coins === "number" ? recipe.options.coins : 1,
        trials,
        pHeads: typeof recipe.options.pHeads === "number" ? recipe.options.pHeads : 0.5,
        includeProportion: recipe.options.includeProportion === true,
      },
    };
  }
  if (recipe.id === "dice") {
    return {
      kind: "dice",
      seedText,
      dice: {
        dice: typeof recipe.options.dice === "number" ? recipe.options.dice : 1,
        sides: typeof recipe.options.sides === "number" ? recipe.options.sides : 6,
        trials,
        includeExtremes: recipe.options.includeExtremes === true,
      },
    };
  }
  return {
    kind: "cards",
    seedText,
    cards: {
      cards: typeof recipe.options.cards === "number" ? recipe.options.cards : 1,
      trials,
      replace: recipe.options.replace === true,
    },
  };
}

function recipeOptions(result: ResultState): AnalysisRecipe["options"] {
  return {
    column: result.column ?? null,
    x: result.x ?? null,
    y: result.y ?? null,
    group: result.group ?? null,
    stacked: result.stacked ?? false,
    binStart: result.binStart ?? null,
    binWidth: result.binWidth ?? null,
    histScale: result.histScale ?? null,
    markMean: result.markMean ?? false,
    markMedian: result.markMedian ?? false,
    percent: result.percent ?? null,
    otherRule: result.otherRule ?? null,
    otherValue: result.otherValue ?? null,
    where: encodeWhere(result.where) || null,
    graphTitle: result.graphTitle ?? null,
    graphX: result.graphX ?? null,
    graphY: result.graphY ?? null,
    predictX: result.predictX ?? null,
  };
}

function stringOption(value: string | number | boolean | null | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function numberOption(value: string | number | boolean | null | undefined): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function simulationSummary(
  request: SimulatorRequest,
  simCols: string[],
  columns: string[],
  rows: string[][],
  seed: number,
  added: number,
  diceSumProbability: (dice: number, sides: number, sum: number) => number,
): { text: string; spoken: string } {
  const trials = added;
  const pct = (value: number) => `${Math.round(value * 100)} percent`;
  let observed = 0;
  let theoretical = 0;
  let label = "Heads";
  if (request.kind === "coins") {
    const headsAt = columns.indexOf(simCols.find((name) => name === "heads" || name === "heads_sim") ?? "");
    const coinCount = request.coins?.coins ?? 1;
    let heads = 0;
    let flips = 0;
    for (const row of rows) {
      const value = Number(row[headsAt]);
      if (!Number.isFinite(value)) continue;
      heads += value;
      flips += coinCount;
    }
    observed = flips ? heads / flips : 0;
    theoretical = request.coins?.pHeads ?? 0.5;
  } else if (request.kind === "dice") {
    label = "Sum of 7";
    const sumAt = columns.indexOf(simCols.find((name) => name === "sum" || name === "sum_sim") ?? "");
    const sums = rows.map((row) => Number(row[sumAt])).filter((value) => Number.isFinite(value));
    observed = sums.length ? sums.filter((value) => value === 7).length / sums.length : 0;
    theoretical = diceSumProbability(request.dice?.dice ?? 1, request.dice?.sides ?? 6, 7);
  } else {
    label = "Heart";
    const suitAt = columns.indexOf(simCols.find((name) => name === "card_1_suit" || name === "card_1_suit_sim") ?? "");
    const suits = rows.map((row) => row[suitAt]).filter((value) => value);
    observed = suits.length ? suits.filter((value) => value === "hearts").length / suits.length : 0;
    theoretical = 0.25;
  }
  const spoken = `${trials} trials added. ${label}: ${pct(observed)}, theoretical ${pct(theoretical)}.`;
  const text = `${spoken} Seed ${seed}.`;
  return { text, spoken };
}

function procTitle(proc: string): string {
  const map: Record<string, string> = {
    summary: "Summary Measures",
    frequency: "Frequency Table",
    histogram: "Histogram",
    boxplot: "Boxplot",
    dotplot: "Dotplot",
    bar: "Bar Chart",
    pie: "Pie Chart",
    stem: "Stem-and-Leaf",
    timeseries: "Time-Series Plot",
    qq: "Normal Probability Plot",
    scatter: "Scatterplot",
    regression: "Correlation & Linear Fit",
    contingency: "Contingency Table",
  };
  return map[proc] ?? proc;
}

function ProcedureDialog(props: {
  item: MenuItem;
  columns: string[];
  numericColumns: string[];
  returnFocus?: HTMLElement | null;
  onClose: () => void;
  onCompute: (result: ResultState) => void;
}) {
  const proc = props.item.proc ?? "";
  const choices = proc === "frequency" || proc === "bar" || proc === "pie" || proc === "contingency" ? props.columns : props.numericColumns;
  const [column, setColumn] = useState(choices[0] ?? props.columns[0] ?? "");
  const [x, setX] = useState(choices[0] ?? "");
  const [y, setY] = useState(choices[1] ?? choices[0] ?? "");
  const [group, setGroup] = useState("");
  const [stacked, setStacked] = useState(false);
  const [whereDraft, setWhereDraft] = useState<WhereDraft>(emptyWhere);
  const [summaryTable, setSummaryTable] = useState(false);
  const [countColumns, setCountColumns] = useState(props.numericColumns.slice(0, 2));
  const [summaryColumns, setSummaryColumns] = useState<string[]>([]);
  const [binNumeric, setBinNumeric] = useState(false);
  const [binStart, setBinStart] = useState("0");
  const [binWidth, setBinWidth] = useState("1");
  const [chartSummary, setChartSummary] = useState(false);
  const needsTwo = proc === "scatter" || proc === "regression" || proc === "contingency" || proc === "bar" || (proc === "pie" && chartSummary);
  const [pareto, setPareto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setCountColumns((current) => current.length >= 2 ? current : props.numericColumns.slice(0, 2));
  }, [props.numericColumns]);

  return (
    <ModalDialog labelledBy="proc-h" returnFocus={props.returnFocus} onClose={props.onClose}>
      <h2 id="proc-h">{t(props.item.label)}</h2>
      {(proc === "bar" || proc === "pie") && (
        <fieldset className="survey-q">
          <legend>{t("Input")}</legend>
          <label className="check"><input type="radio" name="chart-mode" checked={!chartSummary} onChange={() => setChartSummary(false)} /> {t("With data")}</label>
          <label className="check"><input type="radio" name="chart-mode" checked={chartSummary} onChange={() => setChartSummary(true)} /> {t("With summary")}</label>
        </fieldset>
      )}
      {proc === "contingency" && (
        <fieldset className="survey-q">
          <legend>{t("Input")}</legend>
          <label className="check"><input type="radio" name="cont-mode" checked={!summaryTable} onChange={() => setSummaryTable(false)} /> {t("With data")}</label>
          <label className="check"><input type="radio" name="cont-mode" checked={summaryTable} onChange={() => setSummaryTable(true)} /> {t("With summary")}</label>
        </fieldset>
      )}
      {proc === "contingency" && summaryTable ? (
        <>
          <div className="field">
            <label htmlFor="x-col">{t("Row label column")}</label>
            <select id="x-col" value={x} onChange={(e) => setX(e.target.value)}>
              {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          <fieldset className="sample-cols">
            <legend>{t("Count columns")}</legend>
            {props.numericColumns.map((c) => (
              <label key={c} className="check">
                <input
                  type="checkbox"
                  checked={countColumns.includes(c)}
                  onChange={(e) => setCountColumns((current) => e.target.checked ? [...current, c] : current.filter((name) => name !== c))}
                />
                <span lang="en">{c}</span>
              </label>
            ))}
          </fieldset>
        </>
      ) : needsTwo ? (
        <>
          <div className="field">
            <label htmlFor="x-col">{t(proc === "contingency" || proc === "bar" ? "Row variable" : "X variable")}</label>
            <select id="x-col" value={x} onChange={(e) => setX(e.target.value)}>
              {choices.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="y-col">{t(proc === "contingency" || proc === "bar" ? "Column variable" : "Y variable")}</label>
            <select id="y-col" value={y} onChange={(e) => setY(e.target.value)}>
              {choices.map((c) => <option key={c} lang="en">{c}</option>)}
            </select>
          </div>
        </>
      ) : (

        <div className="field">
          <label htmlFor="one-col">{t("Column")}</label>
          <select id="one-col" value={column} onChange={(e) => setColumn(e.target.value)}>
            {choices.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {proc === "summary" && props.numericColumns.length > 1 && (
        <fieldset className="sample-cols">
          <legend>{t("Additional columns")}</legend>
          {props.numericColumns.filter((c) => c !== column).map((c) => (
            <label key={c} className="check">
              <input
                type="checkbox"
                checked={summaryColumns.includes(c)}
                onChange={(e) => setSummaryColumns((current) => e.target.checked ? [...current, c] : current.filter((name) => name !== c))}
              />
              <span lang="en">{c}</span>
            </label>
          ))}
        </fieldset>
      )}
      {(proc === "summary" || proc === "boxplot" || proc === "scatter") && (
        <div className="field">
          <label htmlFor="group-col">{t("Group by (optional)")}</label>
          <select id="group-col" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t("No grouping")}</option>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      {proc === "frequency" && (
        <>
          <label className="check"><input type="checkbox" checked={binNumeric} onChange={(e) => setBinNumeric(e.target.checked)} /> {t("Grouped frequency table (class intervals)")}</label>
          <p className="note">{t("For numeric data, check Grouped frequency table to set a start and class width. Leave it unchecked for one row per distinct value.")}</p>
          {binNumeric && (
            <>
              <div className="field">
                <label htmlFor="freq-start">{t("Start at")}</label>
                <input id="freq-start" value={binStart} onChange={(e) => setBinStart(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="freq-width">{t("Width")}</label>
                <input id="freq-width" value={binWidth} onChange={(e) => setBinWidth(e.target.value)} />
              </div>
            </>
          )}
        </>
      )}
      {(proc === "bar" || proc === "pie") && (
        <label className="check"><input type="checkbox" checked={pareto} onChange={(e) => setPareto(e.target.checked)} /> {t("Order by count descending")}</label>
      )}
      {proc === "bar" && !chartSummary && (
        <label className="check"><input type="checkbox" checked={stacked} onChange={(e) => setStacked(e.target.checked)} /> {t("Stacked bars")}</label>
      )}
      {proc === "timeseries" && (
        <div className="field">
          <label htmlFor="time-col">{t("Time or index column (optional)")}</label>
          <select id="time-col" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t("Row index")}</option>
            {props.columns.map((c) => <option key={c} lang="en">{c}</option>)}
          </select>
        </div>
      )}
      <WhereFields columns={props.columns} draft={whereDraft} onChange={setWhereDraft} />
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="btnrow dialog-actions">
        <button type="button" className="secondary" onClick={props.onClose}>{t("Cancel")}</button>
        <button
          type="button"
          onClick={() => {
            if (proc === "contingency" && summaryTable) {
              const selectedCounts = countColumns.length >= 2 ? countColumns : props.numericColumns.slice(0, 2);
              if (!x || selectedCounts.length < 2) {
                setError(t("Choose a row-label column and at least two count columns."));
                return;
              }
              props.onCompute({
                kind: "contingency",
                title: props.item.label,
                x,
                countColumns: selectedCounts,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if (needsTwo && (!x || !y)) {
              setError(t("Choose both variables."));
              return;
            }
            if (proc === "summary") {
              if (!column) {
                setError(t("Choose a column."));
                return;
              }
              const chosen = [column, ...summaryColumns.filter((name) => name !== column)];
              props.onCompute({
                kind: "summary",
                title: props.item.label,
                column,
                columns: group ? undefined : chosen,
                group: group || undefined,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if ((proc === "bar" || proc === "pie") && chartSummary) {
              if (!x || !y) {
                setError(t("Choose a category column and a count column."));
                return;
              }
              props.onCompute({
                kind: proc as ResultKind,
                title: props.item.label,
                column: x,
                countColumn: y,
                pareto,
                where: whereFromDraft(whereDraft) ?? undefined,
              });
              return;
            }
            if (!needsTwo && !column) {
              setError(t("Choose a column."));
              return;
            }
            props.onCompute({
              kind: proc as ResultKind,
              title: props.item.label,
              column: proc === "bar" ? x : column,
              x,
              y: proc === "bar" ? y : y,
              group: group || undefined,
              stacked,
              binStart: proc === "frequency" && binNumeric ? Number(binStart) : undefined,
              binWidth: proc === "frequency" && binNumeric ? Number(binWidth) : undefined,
              pareto: (proc === "bar" || proc === "pie") ? pareto : undefined,
              where: whereFromDraft(whereDraft) ?? undefined,
            });
          }}
        >
          {t("Compute")}
        </button>
      </div>
    </ModalDialog>
  );
}

const GRAPH_LABELS_KEY = "bw-graph-labels-open";

function GraphLabelFields(props: { result: ResultState; onChange: (result: ResultState) => void }) {
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem(GRAPH_LABELS_KEY) === "1"; } catch { return false; }
  });
  return (
    <details
      className="fold"
      open={open}
      onToggle={(event) => {
        const next = event.currentTarget.open;
        setOpen(next);
        try { localStorage.setItem(GRAPH_LABELS_KEY, next ? "1" : "0"); } catch { /* private mode */ }
      }}
    >
      <summary>{t("Graph labels")}</summary>
      <div className="graph-label-row">
        <div className="field">
          <label htmlFor="graph-title">{t("Graph title")}</label>
          <input id="graph-title" value={props.result.graphTitle ?? ""} onChange={(e) => props.onChange({ ...props.result, graphTitle: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="graph-x">{t("Horizontal axis label")}</label>
          <input id="graph-x" value={props.result.graphX ?? ""} onChange={(e) => props.onChange({ ...props.result, graphX: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="graph-y">{t("Vertical axis label")}</label>
          <input id="graph-y" value={props.result.graphY ?? ""} onChange={(e) => props.onChange({ ...props.result, graphY: e.target.value })} />
        </div>
      </div>
    </details>
  );
}

function ResultView(props: {
  result: ResultState;
  columns: string[];
  rows: string[][];
  numericColumns: string[];
  digits: number;
  protectSmallCells?: boolean;
  onDigits: (digits: number) => void;
  onChange: (r: ResultState) => void;
}) {
  const { result, columns, rows, digits } = props;
  const show = (value: number) => formatDisplay(value, digits);
  const [regressionAlpha, setRegressionAlpha] = useState("0.05");
  const graphLabels = { title: result.graphTitle, x: result.graphX, y: result.graphY };
  const labelEditor = <GraphLabelFields result={result} onChange={props.onChange} />;
  const cells = (name?: string) => {
    const i = columns.indexOf(name ?? "");
    return i < 0 ? [] : rows.map((r) => r[i] ?? "");
  };

  if (result.kind === "summary" && result.column && result.group) {
    const grouped = groupedSummary(cells(result.column), cells(result.group));
    return (
      <OutputTable
        caption={`Summary measures for ${result.column} by ${result.group}`}
        columns={["Group", "n", "Mean", "SD", "Median", "Q1", "Q3"]}
        rows={grouped.groups.map((g) => [g.group, formatInteger(g.summary.n), show(g.summary.mean), show(g.summary.sd), show(g.summary.median), show(g.summary.q1), show(g.summary.q3)])}
        note={`Missing or incomplete rows = ${grouped.missing}. Method: sample SD uses n − 1. Quartiles use the textbook locator method.`}
      />
    );
  }

  if (result.kind === "summary" && result.columns && result.columns.length > 1) {
    const headers = ["Column", "n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"];
    const body = result.columns.map((name) => {
      const s = summaryMeasures(collectNumeric(cells(name)));
      return [name, formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv];
    });
    return (
      <>
        <DisplayDigits digits={digits} onDigits={props.onDigits} />
        <p className="meta-line"><Phrase text="Method: sample SD uses n − 1. Quartiles use the textbook locator method, L = (k/100)n. CV is the SD divided by the absolute mean, times 100." /></p>
        <OutputTable caption="Summary measures for selected columns" columns={headers} rows={body.map((row) => row.map((v) => typeof v === "number" ? show(v) : v))} />
      </>
    );
  }

  if (result.kind === "summary" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const s = summaryMeasures(sample);
    return (
      <>
        <DisplayDigits digits={digits} onDigits={props.onDigits} />
        <p className="meta-line">n = {s.n} · missing = {s.missing} · Method: sample SD uses n − 1. Quartiles use the textbook locator method, L = (k/100)n.</p>
        {ignoredTextNote(sample) && <p className="note" role="status">{ignoredTextNote(sample)}</p>}
        {s.n === 0 && <p className="alert" role="alert"><Phrase text={`No numeric values were found in ${result.column}. Blank cells, NA, and non-numeric text are skipped. Enter numbers, then compute again.`} /></p>}
        {s.n === 1 && <p className="note"><Phrase text="Only 1 numeric value is present. The mean, median, and quartiles equal that value. SD, SE, and variance need at least 2 values, so those cells show an em dash." /></p>}
        {s.n >= 2 && s.sd === 0 && <p className="note"><Phrase text="Every numeric value is the same, so the SD and variance are 0." /></p>}
        <div className="tablewrap" tabIndex={0} role="region" aria-label={t("Summary measures")}>
          <table>
            <caption>{t(`Summary measures for ${result.column}`)}</caption>
            <thead>
              <tr>
                {["n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"].map((h) => <th key={h} scope="col">{t(h)}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr>
                {[formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v, i) => (
                  <td key={i}>{typeof v === "number" ? show(v) : t(String(v))}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="btnrow">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const headers = ["n", "Mean", "SD", "SE", "Median", "Min", "Q1", "Q3", "Max", "IQR", "Variance", "Range", "Sum", "Mode", "CV"];
              const cells = [formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v) => (typeof v === "number" ? show(v) : String(v)));
              void navigator.clipboard.writeText([headers.join(","), cells.join(",")].join("\n"));
            }}
          >
            {t("Copy table as CSV")}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              const cells = [formatInteger(s.n), s.mean, s.sd, s.se, s.median, s.min, s.q1, s.q3, s.max, s.iqr, s.variance, s.range, s.sum, modeText(s.mode), s.cv].map((v) => (typeof v === "number" ? show(v) : String(v)).replace(/,/g, ""));
              void navigator.clipboard.writeText(cells.join("\t"));
            }}
          >
            {t("Copy plain numbers")}
          </button>
        </div>
        {sample.n > 0 && <PercentileBox column={result.column} values={sample.values} />}
        {sample.n > 0 && (
          <HistogramPanel
            column={result.column}
            values={sample.values}
            start={result.binStart}
            width={result.binWidth}
            scale={result.histScale}
            onChange={(binStart, binWidth) => props.onChange({ ...result, binStart, binWidth })}
            onScale={(histScale) => props.onChange({ ...result, histScale })}
            markMean={result.markMean}
            markMedian={result.markMedian}
            onMarks={(markMean, markMedian) => props.onChange({ ...result, markMean, markMedian })}
          />
        )}
        <Gaise text="Describe the shape, center, and spread. Note outliers and whether the sample is a random sample from the population of interest." />
      </>
    );
  }

  if (result.kind === "sampling-dist") {
    return <SamplingDistPanel result={result} digits={digits} onChange={props.onChange} />;
  }
  if (result.kind === "frequency" && result.column) {
    const base = result.binWidth && result.binWidth > 0
      ? groupedFrequencyTable(cells(result.column), result.binStart ?? 0, result.binWidth)
      : frequencyTable(cells(result.column));
    const rule = result.otherRule ?? "none";
    const amount = result.otherValue ?? (rule === "top" ? 5 : 2);
    const f = groupFrequencyOther(base, rule === "below" ? { kind: "below", threshold: amount } : rule === "top" ? { kind: "top", count: amount } : { kind: "none" });
    return (
      <>
        <div className="field">
          <label htmlFor="other-rule">{t("Other bucket")}</label>
          <select
            id="other-rule"
            value={rule}
            onChange={(e) => props.onChange({ ...result, otherRule: e.target.value as ResultState["otherRule"] })}
          >
            <option value="none"><Phrase text="No Other bucket" /></option>
            <option value="below"><Phrase text="Group categories below a frequency" /></option>
            <option value="top"><Phrase text="Keep the top categories" /></option>
          </select>
        </div>
        {rule !== "none" && (
          <div className="field">
            <label htmlFor="other-value">{t(rule === "top" ? "Number of categories to keep" : "Frequency threshold")}</label>
            <input
              id="other-value"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => props.onChange({ ...result, otherValue: Number(e.target.value) })}
            />
          </div>
        )}
        <OutputTable
          caption={`Frequency table for ${result.column}`}
          columns={["Value", "Frequency", "Relative frequency", "Percent", "Cumulative frequency", "Cumulative relative frequency"]}
          rows={f.rows.map((r) => [r.value, formatInteger(r.frequency), formatDisplay(r.relative, 4), formatPercent(r.relative, 1), formatInteger(r.cumulative), formatDisplay(r.cumulativeRelative, 4)])}
          note={`n = ${f.n}, missing = ${f.missing}.${f.grouped ? ` Other combines ${f.grouped} categories.` : ""}`}
        />
      </>
    );
  }

  if (result.kind === "histogram" && result.column) {
    const sample = collectNumeric(cells(result.column));
    return (
      <>
        <HistogramPanel
          column={result.column}
          values={sample.values}
          start={result.binStart}
          width={result.binWidth}
          scale={result.histScale}
          labels={graphLabels}
          onChange={(binStart, binWidth) => props.onChange({ ...result, binStart, binWidth })}
          onScale={(histScale) => props.onChange({ ...result, histScale })}
          markMean={result.markMean}
          markMedian={result.markMedian}
          onMarks={(markMean, markMedian) => props.onChange({ ...result, markMean, markMedian })}
        />
        {labelEditor}
      </>
    );
  }
  if (result.kind === "boxplot" && result.column && result.group) {
    return <><GroupedBoxplotChart column={result.column} groups={groupedValues(cells(result.column), cells(result.group))} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "boxplot" && result.column) {
    return <><BoxplotChart column={result.column} stats={boxplotStats(collectNumeric(cells(result.column)))} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "stem" && result.column) {
    const stem = stemAndLeaf(collectNumeric(cells(result.column)).values);
    return (
      <>
        <p className="meta-line">{stem.note}</p>
        <p className="note"><Phrase text={`Stem-and-leaf of ${collectNumeric(cells(result.column)).n} values of ${result.column}. ${stem.rows.length} stems. ${stem.note}`} /></p>
        <OutputTable caption={`Stem-and-leaf for ${result.column}`} columns={["Stem", "Leaves", "Count"]} rows={stem.rows.map((r) => [r.stem, r.leaves, r.count])} />
      </>
    );
  }
  if (result.kind === "qq" && result.column) {
    return <><QQChart column={result.column} points={normalQQ(collectNumeric(cells(result.column)).values)} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "timeseries" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const xs = result.group
      ? collectNumeric(cells(result.group)).values
      : sample.values.map((_, i) => i + 1);
    const n = Math.min(sample.values.length, xs.length);
    return <><TimeSeriesChart column={result.column} values={sample.values.slice(0, n)} xs={xs.slice(0, n)} xLabel={result.group ?? "Index"} labels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "dotplot" && result.column) {
    const sample = collectNumeric(cells(result.column));
    const stats = summaryMeasures(sample);
    return (
      <>
        <MarkerChecks result={result} onChange={props.onChange} />
        <DotplotChart column={result.column} values={sample.values} stats={{ mean: stats.mean, median: stats.median, sd: stats.sd }} markMean={result.markMean} markMedian={result.markMedian} labels={graphLabels} />
        {labelEditor}
      </>
    );
  }
  if (result.kind === "bar" && result.x && result.y) {
    const table = twoWayCounts(cells(result.x), cells(result.y));
    return <><GroupedBarChart rowName={result.x} colName={result.y} rowLabels={table.rowLabels} colLabels={table.colLabels} counts={table.counts} stacked={!!result.stacked} labels={graphLabels} />{labelEditor}</>;
  }
  if ((result.kind === "bar" || result.kind === "pie") && result.column) {
    const summary = result.countColumn
      ? countsFromSummary(cells(result.column), cells(result.countColumn), !!result.pareto)
      : null;
    const f = summary ? null : frequencyTable(cells(result.column));
    let labels = summary ? summary.labels : f!.rows.map((r) => r.value);
    let counts = summary ? summary.counts : f!.rows.map((r) => r.frequency);
    if (!summary && result.pareto) {
      const order = labels.map((label, i) => ({ label, count: counts[i] ?? 0 })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
      labels = order.map((item) => item.label);
      counts = order.map((item) => item.count);
    }
    return result.kind === "bar"
      ? <><BarChart column={result.column} labels={labels} counts={counts} graphLabels={graphLabels} />{labelEditor}</>
      : <><PieChart column={result.column} labels={labels} counts={counts} graphLabels={graphLabels} />{labelEditor}</>;
  }
  if (result.kind === "scatter" && result.x && result.y && result.group) {
    const groupCells = cells(result.group);
    const xs = cells(result.x);
    const ys = cells(result.y);
    const points: Array<{ x: number; y: number; group: string }> = [];
    for (let i = 0; i < Math.min(xs.length, ys.length, groupCells.length); i++) {
      const x = Number(xs[i]);
      const y = Number(ys[i]);
      const group = groupCells[i]?.trim() ?? "";
      if (!group || !Number.isFinite(x) || !Number.isFinite(y)) continue;
      points.push({ x, y, group });
    }
    return (
      <>
        <ScatterChart
          xName={result.x}
          yName={result.y}
          x={points.map((point) => point.x)}
          y={points.map((point) => point.y)}
          groups={points.map((point) => point.group)}
          groupName={result.group}
          labels={graphLabels}
        />
        {labelEditor}
      </>
    );
  }
  if ((result.kind === "scatter" || result.kind === "regression") && result.x && result.y) {
    const labels = [""];
    return (
      <>
        {labels.map((label) => {
          const pairs = collectPairs(cells(result.x!), cells(result.y!));
          const fit = result.kind === "regression" ? linearFit(pairs) : null;
          const suffix = "";
          return (
            <section key={label || "all"}>
              <ScatterChart xName={result.x!} yName={result.y!} x={pairs.x} y={pairs.y} fit={fit} labels={graphLabels} />
              {fit && Number.isFinite(fit.slope) && (
                <ScatterChart
                  xName={result.x!}
                  yName="Residual"
                  x={pairs.x}
                  y={residuals(pairs, fit)}
                  baseline={0}
                  titleOverride={`Residual plot of ${result.y} versus ${result.x}${suffix}`}
                />
              )}
              {fit && !Number.isFinite(fit.slope) && (
                <p className="alert" role="alert">
                  {fit.n < 3
                    ? "A linear fit with inference needs at least 3 complete pairs. Add more rows, then compute again."
                    : "The X values are all the same, so a slope cannot be estimated. Choose an X variable that varies."}
                </p>
              )}
              {fit && Number.isFinite(fit.slope) && fit.n >= 3 && (
                <>
                  <DisplayDigits digits={digits} onDigits={props.onDigits} />
                  <OutputTable
                    caption={`Correlation and linear fit${suffix}`}
                    columns={["Parameter", "Estimate", "SE", "t", "P-value"]}
                    rows={[
                      ["r", show(fit.r), "—", "—", "—"],
                      ["R-squared", show(fit.rSquared), "—", "—", "—"],
                      ["Slope", show(fit.slope), show(fit.slopeSe), fit.se === 0 ? "—" : show(fit.slopeT), fit.se === 0 ? "—" : formatPValue(fit.slopeP, digits)],
                      ["Intercept", show(fit.intercept), show(fit.interceptSe), fit.se === 0 ? "—" : show(fit.interceptT), fit.se === 0 ? "—" : formatPValue(fit.interceptP, digits)],
                    ]}
                    note={`Method: least-squares linear fit. ŷ = ${show(fit.intercept)} + ${show(fit.slope)} x · n = ${fit.n} complete pairs · missing = ${fit.missing}`}
                  />
                  {fit.se === 0 && <p className="note" role="status">{t("Perfect linear fit: residual SE = 0, so t is infinite or undefined.")}</p>}
                  {result.kind === "regression" && Number.isFinite(fit.se) && (
                    <PredictionBox fit={fit} value={result.predictX ?? ""} digits={digits} onChange={(predictX) => props.onChange({ ...result, predictX })} />
                  )}
                  {Number.isFinite(fit.se) && (
                    <OutputTable
                      caption={`Regression intervals at the mean of X${suffix}`}
                      columns={["Interval", "Estimate", "Lower", "Upper"]}
                      rows={[
                        ["95% CI for slope", show(fit.slope), show(slopeInterval(fit).lower), show(slopeInterval(fit).upper)],
                        ["95% CI for mean response", show(meanResponseInterval(fit, fit.xMean).fit), show(meanResponseInterval(fit, fit.xMean).lower), show(meanResponseInterval(fit, fit.xMean).upper)],
                        ["95% prediction interval", show(predictionInterval(fit, fit.xMean).fit), show(predictionInterval(fit, fit.xMean).lower), show(predictionInterval(fit, fit.xMean).upper)],
                      ]}
                    />
                  )}
                  <div className="field">
                    <label htmlFor="reg-alpha">{t("Significance level α")}</label>
                    <input id="reg-alpha" value={regressionAlpha} onChange={(e) => setRegressionAlpha(e.target.value)} />
                  </div>
                  <div className="note">
                    <h3>{t("Interpretation")}</h3>
                    {interpret({
                      kind: "slope",
                      variable: result.x!,
                      variable2: result.y!,
                      level: 0.95,
                      alpha: Number(regressionAlpha) > 0 && Number(regressionAlpha) < 1 ? Number(regressionAlpha) : 0.05,
                      pValue: fit.slopeP,
                      lower: slopeInterval(fit).lower,
                      upper: slopeInterval(fit).upper,
                      alternative: "two",
                      digits: 4,
                      language: document.documentElement.lang === "es" ? "es" : "en",
                    }).map((line) => <p key={line}>{line}</p>)}
                    {interpret({
                      kind: "correlation",
                      variable: result.x!,
                      variable2: result.y!,
                      level: 0.95,
                      alpha: 0.05,
                      r: fit.r,
                      digits: 4,
                      language: document.documentElement.lang === "es" ? "es" : "en",
                    }).map((line) => <p key={line}>{line}</p>)}
                  </div>
                  <Gaise text="Check linearity and constant spread. Correlation does not by itself establish causation. Note high-leverage points." />
                </>
              )}
            </section>
          );
        })}
        {labelEditor}
      </>
    );
  }
  if (result.kind === "contingency" && result.x && (result.y || (result.countColumns && result.countColumns.length >= 2))) {
    const table = result.countColumns && result.countColumns.length >= 2
      ? contingencyFromSummary(cells(result.x), result.countColumns, result.countColumns.map((name) => cells(name)))
      : contingencyTable(cells(result.x), cells(result.y));
    if (props.protectSmallCells && table.counts.some((row) => row.some((count) => count > 0 && count < 5))) {
      return (
        <p className="alert" role="alert">
          <Phrase text="This class dataset has a crosstab cell with fewer than 5 responses. Merge or suppress small categories before showing the table." />
        </p>
      );
    }
    const mode = result.percent ?? "count";
    const cell = (i: number, j: number) => {
      const count = table.counts[i][j];
      if (mode === "row") return table.rowTotals[i] ? formatPercent(count / table.rowTotals[i], 1) : "—";
      if (mode === "col") return table.colTotals[j] ? formatPercent(count / table.colTotals[j], 1) : "—";
      if (mode === "total") return table.total ? formatPercent(count / table.total, 1) : "—";
      return count;
    };
    return (
      <>
        <div className="field">
          <label htmlFor="pct-mode">{t("Show")}</label>
          <select id="pct-mode" value={mode} onChange={(e) => props.onChange({ ...result, percent: e.target.value as ResultState["percent"] })}>
            <option value="count"><Phrase text="Counts" /></option>
            <option value="row"><Phrase text="Row percents" /></option>
            <option value="col"><Phrase text="Column percents" /></option>
            <option value="total"><Phrase text="Total percents" /></option>
          </select>
        </div>
        <OutputTable
          caption={result.countColumns ? `Contingency table: ${result.x} by counts` : `Contingency table: ${result.x} by ${result.y}`}
          columns={[result.x, ...table.colLabels, "Total"]}
          rows={[
            ...table.rowLabels.map((lab, i) => [lab, ...table.colLabels.map((_, j) => cell(i, j)), mode === "count" ? table.rowTotals[i] : ""]),
            ["Total", ...table.colTotals, table.total],
          ]}
          note={`n = ${table.total}, missing pairs = ${table.missing}. Expected counts and chi-square contributions are available from Inference > Chi-Square Independence.`}
        />
      </>
    );
  }
  return <p><Phrase text="Choose a column to continue." /></p>;
}

function PercentileBox(props: { column: string; values: number[] }) {
  const [draft, setDraft] = useState("80");
  const [message, setMessage] = useState<string | null>(null);
  return (
    <form
      className="bin-controls percentile-box"
      onSubmit={(e) => {
        e.preventDefault();
        const p = Number(draft);
        if (!Number.isFinite(p) || p < 0 || p > 100) {
          setMessage("Enter a percentile from 0 to 100.");
          return;
        }
        const value = locatorPercentile(sortedCopy(props.values), p / 100);
        setMessage(`The ${formatNumber(p, 4)} percentile of ${props.column} is ${formatNumber(value, 6)}.`);
      }}
    >
      <div className="field">
        <label htmlFor="percentile-p">{t("Percentile from 0 to 100")}</label>
        <input id="percentile-p" type="number" min="0" max="100" step="any" value={draft} onChange={(e) => setDraft(e.target.value)} />
      </div>
      <button type="submit"><Phrase text="Show percentile" /></button>
      {message && <p className="note" role="status">{message}</p>}
    </form>
  );
}

function PredictionBox(props: { fit: LinearFit; value: string; digits: number; onChange: (value: string) => void }) {
  const x = Number(props.value);
  const ready = props.value.trim() !== "" && Number.isFinite(x);
  const show = (value: number) => formatDisplay(value, props.digits);
  const mean = ready ? meanResponseInterval(props.fit, x) : null;
  const pred = ready ? predictionInterval(props.fit, x) : null;
  return (
    <div className="field">
      <label htmlFor="predict-x">{t("Predict Y at X")}</label>
      <input id="predict-x" className="compact-input" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      {ready && mean && pred && (
        <OutputTable
          caption={`Prediction at X = ${props.value}`}
          columns={["Quantity", "Estimate", "Lower", "Upper"]}
          rows={[
            ["Predicted Y", show(predict(props.fit, x)), "—", "—"],
            ["95% CI for mean response", show(mean.fit), show(mean.lower), show(mean.upper)],
            ["95% prediction interval", show(pred.fit), show(pred.lower), show(pred.upper)],
          ]}
        />
      )}
      {props.value.trim() !== "" && !Number.isFinite(x) && <p className="alert" role="alert">{t("Enter a numeric X value.")}</p>}
    </div>
  );
}

function SamplingDistPanel(props: { result: ResultState; digits: number; onChange: (result: ResultState) => void }) {
  const [p, setP] = useState(props.result.simP ?? "0.5");
  const [n, setN] = useState(props.result.simN ?? "30");
  const [runs, setRuns] = useState(props.result.simRuns ?? "1000");
  const [seed, setSeed] = useState(props.result.simSeed ?? "1");
  const [error, setError] = useState<string | null>(null);
  const [sim, setSim] = useState<ReturnType<typeof simulateSampleProportions> | null>(null);
  const show = (value: number) => formatDisplay(value, props.digits);
  return (
    <>
      <div className="field">
        <label htmlFor="sd-p">{t("Success probability")}</label>
        <input id="sd-p" value={p} onChange={(e) => setP(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-n">{t("Sample size")}</label>
        <input id="sd-n" value={n} onChange={(e) => setN(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-runs">{t("Number of samples")}</label>
        <input id="sd-runs" value={runs} onChange={(e) => setRuns(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="sd-seed">{t("Seed")}</label>
        <input id="sd-seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
      </div>
      <button type="button" onClick={() => {
        try {
          const next = simulateSampleProportions(Number(p), Number(n), Number(runs), Number(seed));
          setSim(next);
          setError(null);
          props.onChange({ ...props.result, simP: p, simN: n, simRuns: runs, simSeed: seed });
        } catch (err) {
          setError(err instanceof Error ? err.message : "The sampling distribution could not be simulated.");
        }
      }}>{t("Compute")}</button>
      {error && <p className="alert" role="alert">{error}</p>}
      {sim && (
        <>
          <OutputTable
            caption="Sample proportions"
            columns={["Quantity", "Value"]}
            rows={[
              ["Samples", sim.runs],
              ["Sample size", sim.n],
              ["Mean of sample proportions", show(sim.mean)],
              ["SD of sample proportions", show(sim.sd)],
              ["Population proportion", show(sim.theoreticalMean)],
              ["Theoretical SD", show(sim.theoreticalSd)],
            ]}
            note={`Binary population with p = ${sim.p}. Seed ${sim.seed}.`}
          />
          <HistogramChart column="Sample proportion" bins={histogramBins(sim.proportions)} n={sim.proportions.length} />
        </>
      )}
    </>
  );
}

function HistogramPanel(props: {
  column: string;
  values: number[];
  start?: number;
  width?: number;
  scale?: "frequency" | "relative" | "density";
  onChange: (start: number, width: number) => void;
  onScale: (scale: "frequency" | "relative" | "density") => void;
  markMean?: boolean;
  markMedian?: boolean;
  onMarks: (markMean: boolean, markMedian: boolean) => void;
  labels?: { title?: string; x?: string; y?: string };
}) {
  const defaults = niceHistogramDefaults(props.values);
  const start = props.start ?? defaults.start;
  const width = props.width ?? defaults.width;
  const scale = props.scale ?? "frequency";
  const [startDraft, setStartDraft] = useState(String(start));
  const [widthDraft, setWidthDraft] = useState(String(width));
  useEffect(() => {
    setStartDraft(String(start));
    setWidthDraft(String(width));
  }, [props.column, start, width]);
  const bins = histogramBins(props.values, start, width);
  return (
    <>
      <form
        className="bin-controls hist-strip"
        onSubmit={(e) => {
          e.preventDefault();
          const nextStart = Number(startDraft);
          const nextWidth = Number(widthDraft);
          if (Number.isFinite(nextStart) && nextWidth > 0) props.onChange(nextStart, nextWidth);
        }}
      >
        <div className="field">
          <label htmlFor="hist-scale">{t("Histogram scale")}</label>
          <select id="hist-scale" value={scale} onChange={(e) => props.onScale(e.target.value as "frequency" | "relative" | "density")}>
            <option value="frequency">{t("Frequency")}</option>
            <option value="relative">{t("Relative frequency")}</option>
            <option value="density">{t("Density")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="bin-start">{t("Bin start")}</label>
          <input id="bin-start" className="compact-input" type="number" step="any" value={startDraft} onChange={(e) => setStartDraft(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="bin-width">{t("Bin width")}</label>
          <input id="bin-width" className="compact-input" type="number" step="any" min="0" value={widthDraft} onChange={(e) => setWidthDraft(e.target.value)} />
        </div>
        <button type="submit"><Phrase text="Update bins" /></button>
        <MarkerChecks
          result={{ kind: "histogram", title: "Histogram", markMean: props.markMean, markMedian: props.markMedian }}
          onChange={(next) => props.onMarks(!!next.markMean, !!next.markMedian)}
        />
      </form>
      <HistogramChart
        key={`${props.column}-${props.values.length}-${start}-${width}`}
        column={props.column}
        bins={bins}
        n={props.values.length}
        values={props.values}
        scale={scale}
        stats={(() => {
          const summary = summaryMeasures(collectNumeric(props.values.map(String)));
          return { mean: summary.mean, median: summary.median, sd: summary.sd };
        })()}
        markMean={props.markMean}
        markMedian={props.markMedian}
        labels={props.labels}
      />
    </>
  );
}

function MarkerChecks(props: { result: ResultState; onChange: (result: ResultState) => void }) {
  return (
    <div className="marker-checks">
      <label className="check">
        <input type="checkbox" checked={!!props.result.markMean} onChange={(e) => props.onChange({ ...props.result, markMean: e.target.checked })} />
        {t("Mark mean")}
      </label>
      <label className="check">
        <input type="checkbox" checked={!!props.result.markMedian} onChange={(e) => props.onChange({ ...props.result, markMedian: e.target.checked })} />
        {t("Mark median")}
      </label>
    </div>
  );
}

function modeText(mode: number[] | "none" | "multiple"): string {
  if (mode === "none" || mode === "multiple") return mode;
  return mode.map(String).join(", ");
}

function OutputTable(props: { caption: string; columns: string[]; rows: Array<Array<string | number>>; note?: string }) {
  return (
    <>
      {props.note && <p className="meta-line">{props.note}</p>}
      <div className="tablewrap" tabIndex={0} role="region" aria-label={props.caption}>
        <table>
          <caption>{props.caption}</caption>
          <thead>
            <tr>{props.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
          </thead>
          <tbody>
            {props.rows.map((r, i) => (
              <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const text = [props.columns.join(","), ...props.rows.map((r) => r.join(","))].join("\n");
          void navigator.clipboard.writeText(text);
        }}
      >
        Copy table as CSV
      </button>
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const plain = (cell: string | number) => String(cell).replace(/,/g, "");
          const text = props.rows.map((r) => r.map(plain).join("\t")).join("\n");
          void navigator.clipboard.writeText(text);
        }}
      >
        Copy plain numbers
      </button>
    </>
  );
}

function Gaise({ text }: { text: string }) {
  return (
    <div className="gaise-box">
      <strong><Phrase text="Conditions & Scope (GAISE):" /></strong> <Phrase text={text} />
    </div>
  );
}
