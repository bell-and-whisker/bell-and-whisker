import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { tableFromText, tableToCsv, tableToTsv, CsvError } from "./data/csv";
import { isDatasetId, parseVersionedData } from "./data/data-url";
import { parseInlineData, readUrlState } from "./data/url";
import { DataGrid } from "./grid/DataGrid";
import {
  collectNumeric,
  formatPlaces,
  histogramBins,
  summaryMeasures,
} from "./stats";
import type { CanvasImportResult } from "./survey/canvas-analysis";
import { kAnonymityFlags, mergeSmallCategories, suppressSmallCategories } from "./survey/k-anonymity";
import type { HelpTopic } from "./ui/HelpPages";
import { focusResultsHeading, ModalDialog } from "./ui/ModalDialog";
import type { InferenceCard, InferenceProc } from "./ui/InferencePanel";
import type { ProbProc } from "./ui/ProbabilityPanel";
import type { SimulatorRequest } from "./ui/SimulatorDialog";
import type { SimKind } from "./stats/trial-sims";
import { loadFeature, useFeature } from "./ui/use-feature";
import { MENUS, type MenuItem } from "./ui/menus";
import { decodeShareState, DownloadBlockedError, encodeShareState, loadWorkspace, saveTextFile, saveWorkspace, storageAvailable } from "./workspace/persist";
import { publicPageUrl } from "./public-url";
import { inferenceRecipeFromOptions, missingRecipeColumn, parseProject, type AnalysisRecipe } from "./workspace/project";
import { decodeWhere, encodeWhere } from "./stats/where";
import { assetUrl } from "./base-url";
import { spokenMath } from "./ui/stat-text";
import { ResultsPane } from "./ui/ResultsPane";
import { applyDocumentLanguage, readLanguage, saveLanguage, TRANSLATION_REVIEWED, type Language } from "./i18n/language";
import { applyTheme, readTheme, saveTheme, type ThemeName } from "./ui/theme";
import { setSpanishModule, t } from "./i18n/runtime";
import { Data, Phrase } from "./i18n/Phrase";
import { analysisSteps, decodeAnalysisLink, encodeAnalysisLink } from "./workspace/share-recipe";
import { statusSpeech, tableSizeLabel } from "./ui/a11y-text";
import { ProcedureDialog } from "./ui/ProcedureDialog";
import { useViewState } from "./view/ViewState";
import { analysisResult, viewLead } from "./view/view-state";
import type { ResultState } from "./view/types";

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
  const { view, dispatch } = useViewState();
  const result = analysisResult(view);
  const inferenceCard = view.kind === "analysis" ? view.inference : null;
  const probProc = view.kind === "probability" ? view.proc : null;
  const surveyOpen = view.kind === "survey";
  const hubOpen = view.kind === "hub";
  const outlierOpen = view.kind === "outlier";
  const [mobileTab, setMobileTab] = useState<"data" | "analyze" | "results">("data");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [inferenceProc, setInferenceProc] = useState<InferenceProc | null>(null);
  const [sampleSizeOpen, setSampleSizeOpen] = useState(false);
  const [featureLoadError, setFeatureLoadError] = useState<string | null>(null);
  const sampleSizeUi = useFeature(sampleSizeOpen, "sample-size", () => import("./ui/SampleSizeDialog"), () => {
    setSampleSizeOpen(false);
    setFeatureLoadError("Sample Size and Margin of Error could not be opened. Choose it again.");
  });
  const [inferenceEdit, setInferenceEdit] = useState<import("./ui/InferencePanel").InferenceRecipe | null>(null);
  const [editingInference, setEditingInference] = useState(false);
  const [recipes, setRecipes] = useState<AnalysisRecipe[]>([]);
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
    dispatch({ type: "show-empty" });
    setFeatureLoadError("The probability calculator could not be opened. Choose it again.");
  });
  const hubUi = useFeature(hubOpen, "simulate-hub", () => import("./ui/SimulateHub"), () => {
    dispatch({ type: "show-empty" });
    setFeatureLoadError("The simulations hub could not be opened. Choose it again.");
  });
  const outlierUi = useFeature(outlierOpen, "outlier-sim", () => import("./ui/OutlierSim"), () => {
    dispatch({ type: "show-empty" });
    setFeatureLoadError("The outlier demo could not be opened. Choose it again.");
  });
  const surveyUi = useFeature(surveyOpen, "survey", () => import("./ui/SurveyPanel"), () => {
    dispatch({ type: "show-empty" });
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
          dispatch({ type: "show-survey", title: def.title, tab: "take", hosted: def });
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
    const lead = viewLead(view);
    document.title = [lead, place, "Bell and Whisker"].filter(Boolean).join(" – ");
  }, [datasetName, view]);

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
        dispatch({
          type: "show-analysis",
          result: { kind: "notice", title: card.title, message: card.title },
          inference: { ...card, recipe: inferenceRecipeFromOptions(recipe.options) },
        });
      } else {
        dispatch({
          type: "show-analysis",
          inference: null,
          result: {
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
          },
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
      dispatch({
        type: "show-empty",
        notice: {
          kind: "notice",
          title: "Dataset replaced",
          message: `${message} ${nextName} is the replacement for ${entry.name}.`,
          replacedBy: nextSlug,
        },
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
      dispatch({ type: "clear-replaced" });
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
    const numeric = cols.filter((c) => collectNumeric(columnCells(c, cols, dataRows)).n > 0);
    const first = numeric[0] ?? cols[0];
    const second = numeric[1] ?? cols[1] ?? first;
    if (proc === "summary" || proc === "histogram" || proc === "boxplot" || proc === "dotplot" || proc === "frequency" || proc === "bar" || proc === "pie" || proc === "stem" || proc === "qq" || proc === "timeseries") {
      dispatch({ type: "show-analysis", inference: null, result: { kind: proc, title: procTitle(proc), column: x && cols.includes(x) ? x : first } });
      setMobileTab("results");
      focusResults();
    } else if (proc === "scatter" || proc === "regression") {
      dispatch({
        type: "show-analysis",
        inference: null,
        result: {
          kind: proc,
          title: procTitle(proc),
          x: x && cols.includes(x) ? x : first,
          y: y && cols.includes(y) ? y : second,
        },
      });
      setMobileTab("results");
      focusResults();
    } else if (proc === "contingency") {
      dispatch({ type: "show-analysis", inference: null, result: { kind: "contingency", title: "Contingency Table", x: cols[0], y: cols[1] ?? cols[0] } });
      setMobileTab("results");
      focusResults();
    }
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
    if (item.sprint2) {
      dispatch({
        type: "show-analysis",
        inference: null,
        result: {
          kind: "notice",
          title: item.label,
          message: `${item.label} is scheduled for the next sprint. The statistical engine for this procedure is already in the app and covered by reference tests.`,
        },
      });
      setMobileTab("results");
      announce(`${item.label} is scheduled for the next sprint.`);
      focusResults();
      return;
    }
    if (item.proc && ["normal", "t", "chisq", "f", "binomial", "custom"].includes(item.proc)) {
      setFeatureLoadError(null);
      dispatch({ type: "show-probability", proc: item.proc as ProbProc, title: item.label });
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
      dispatch({ type: "show-outlier" });
      setMobileTab("results");
      announce("Outlier demo is open. Move the marked point and watch the mean, median, or fitted line.");
      focusResults();
      return;
    }
    if (item.proc === "hub") {
      dispatch({ type: "show-hub" });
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
      setInferenceProc(item.proc as InferenceProc);
      setMobileTab("analyze");
      return;
    }
    if (item.proc === "survey") {
      dispatch({ type: "show-survey", title: "Survey Builder & Merger (legacy)", tab: "build", hosted: null });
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
      dispatch({ type: "show-analysis", inference: null, result: { kind: "sampling-dist", title: "Sampling Distribution", simP: "0.5", simN: "30", simRuns: "1000", simSeed: "1" } });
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
    const summary = simulationSummary(request, simColumns.current, nextColumns, nextRows, seed, table.rows.length, sims.diceSumProbability);
    dispatch({
      type: "show-analysis",
      inference: null,
      result: { kind: "notice", title: request.kind === "coins" ? "Coin Flips" : request.kind === "dice" ? "Dice Rolls" : "Card Draws", message: summary.text },
    });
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
      dispatch({ type: "show-empty" });
      if (parsed.schemaVersion !== 2 || parsed.recipes.length === 0) {
        setRecipes([]);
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
      dispatch({
        type: "show-analysis",
        inference: lastCard,
        result: lastCard ? { kind: "notice", title: lastCard.title, message: lastCard.title } : (lastResult ?? { kind: "notice", title: "Analysis", message: "Analysis" }),
      });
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
            tabIndex={-1}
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
            tabIndex={-1}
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
            tabIndex={-1}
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
                    dispatch({ type: "show-analysis", inference: null, result: { kind: "summary", title: "Summary Measures", column: col } });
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

        <ResultsPane
          mobileTab={mobileTab}
          tx={tx}
          columns={columns}
          rows={rows}
          numericColumns={numericColumns}
          digits={displayDigits}
          onDigits={setDisplayDigits}
          canvasSurveyActive={canvasSurveyActive}
          lastSim={lastSim}
          onRunAgain={() => { if (lastSim) void runSimulation(lastSim, true); }}
          onCopyLink={copyAnalysisLink}
          onCopySteps={copyAnalysisSteps}
          onOpenPicker={(opener) => { dialogReturnFocus.current = opener; setPickerOpen(true); }}
          onShowResults={() => setMobileTab("results")}
          announce={announce}
          probabilityUi={probabilityUi}
          hubUi={hubUi}
          outlierUi={outlierUi}
          surveyUi={surveyUi}
          inferenceUi={inferenceUi}
          onEditInference={(recipe, proc) => { setInferenceEdit(recipe); setEditingInference(true); setInferenceProc(proc); }}
          onAnalysisChange={(next) => {
            dispatch({ type: "patch-analysis", result: next });
            setRecipes((current) => {
              if (current.length === 0) return current;
              const last = current[current.length - 1];
              if (last.id !== next.kind) return current;
              return [...current.slice(0, -1), { id: next.kind, options: recipeOptions(next) }];
            });
          }}
        />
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
            dispatch({ type: "show-empty" });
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
            dispatch({ type: "show-analysis", inference: card, result: { kind: "notice", title: card.title, message: card.title } });
            if (card.recipe) {
              setRecipes((current) => editingInference && current.length > 0
                ? current.map((recipe, index) => index === current.length - 1 ? { id: card.recipe!.proc, options: { ...card.recipe } } : recipe)
                : [...current, { id: card.recipe!.proc, options: { ...card.recipe } }]);
            }
            setEditingInference(false);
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
          rows={rows}
          numericColumns={numericColumns}
          onClose={() => { setDialog(null); restoreFocus(); }}
          onCompute={(next) => {
            focusResultsHeading();
            setDialog(null);
            dispatch({ type: "show-analysis", inference: null, result: next });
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
