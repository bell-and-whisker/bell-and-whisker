import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { tableSizeLabel } from "../ui/a11y-text";
import { spokenCard } from "../stats/card-speech";
import { t } from "../i18n/runtime";
import { dataLang } from "../i18n/Phrase";
import { ModalDialog } from "../ui/ModalDialog";

const OVERSCAN = 8;

export interface DataGridProps {
  columns: string[];
  rows: string[][];
  caption: string;
  density: "comfortable" | "compact";
  onChange: (columns: string[], rows: string[][]) => void;
  onAnnounce: (message: string) => void;
  leading?: ReactNode;
}

export function DataGrid({ columns, rows, caption, density, onChange, onAnnounce, leading }: DataGridProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewH, setViewH] = useState(360);
  const [focus, setFocus] = useState({ r: 0, c: 0 });
  const [anchor, setAnchor] = useState({ r: 0, c: 0 });
  const focusRef = useRef(focus);
  const anchorRef = useRef(anchor);
  const extendFocus = useRef(false);
  const focusTicket = useRef(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [renameCol, setRenameCol] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [leaving, setLeaving] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const skipBlurCommit = useRef(false);
  const [headerFocus, setHeaderFocus] = useState<number | null>(null);
  const headerFocusRef = useRef<number | null>(null);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [resizeTarget, setResizeTarget] = useState<"rows" | "columns">("rows");
  const [resizeAction, setResizeAction] = useState<"add" | "remove">("add");
  const [resizeCount, setResizeCount] = useState("1");
  const [resizeConfirm, setResizeConfirm] = useState(false);
  const resizeButtonRef = useRef<HTMLButtonElement>(null);
  const undoStack = useRef<Array<{ columns: string[]; rows: string[][] }>>([]);
  const redoStack = useRef<Array<{ columns: string[]; rows: string[][] }>>([]);
  const applyingHistory = useRef(false);
  const rowH = density === "comfortable" ? 44 : 28;

  const snapshot = () => ({ columns: columns.slice(), rows: rows.map((row) => row.slice()) });
  const emitChange = (nextCols: string[], nextRows: string[][]) => {
    if (!applyingHistory.current) {
      undoStack.current.push(snapshot());
      if (undoStack.current.length > 40) undoStack.current.shift();
      redoStack.current = [];
    }
    onChange(nextCols, nextRows);
  };
  const undoEdit = () => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(snapshot());
    applyingHistory.current = true;
    onChange(previous.columns, previous.rows);
    applyingHistory.current = false;
    setEditing(false);
    onAnnounce("Undid the last grid edit.");
  };
  const redoEdit = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(snapshot());
    applyingHistory.current = true;
    onChange(next.columns, next.rows);
    applyingHistory.current = false;
    setEditing(false);
    onAnnounce("Redid the last grid edit.");
  };

  const rowCount = Math.max(rows.length, 1);
  const colCount = Math.max(columns.length, 1);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setViewH(el.clientHeight));
    ro.observe(el);
    setViewH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const start = Math.max(0, Math.floor(scrollTop / rowH) - OVERSCAN);
  const visible = Math.ceil(viewH / rowH) + OVERSCAN * 2;
  const end = Math.min(rowCount, start + visible);

  const ensureVisible = useCallback((r: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const top = r * rowH;
    const header = rowH;
    if (top < el.scrollTop + header) el.scrollTop = Math.max(0, top - header);
    else if (top + rowH > el.scrollTop + el.clientHeight) el.scrollTop = top + rowH - el.clientHeight;
  }, [rowH]);

  const focusHeader = (c: number) => {
    const nc = Math.max(0, Math.min(colCount - 1, c));
    headerFocusRef.current = nc;
    setHeaderFocus(nc);
    setEditing(false);
    focusRef.current = { r: 0, c: nc };
    setFocus({ r: 0, c: nc });
    const ticket = ++focusTicket.current;
    const header = scrollerRef.current?.querySelector<HTMLElement>(`[data-hc="${nc}"]`);
    if (header) header.focus();
    else requestAnimationFrame(() => {
      if (ticket !== focusTicket.current) return;
      scrollerRef.current?.querySelector<HTMLElement>(`[data-hc="${nc}"]`)?.focus();
    });
  };

  const move = (r: number, c: number, extend = false) => {
    const nr = Math.max(0, Math.min(rowCount - 1, r));
    const nc = Math.max(0, Math.min(colCount - 1, c));
    headerFocusRef.current = null;
    setHeaderFocus(null);
    focusRef.current = { r: nr, c: nc };
    setFocus({ r: nr, c: nc });
    if (!extend) {
      anchorRef.current = { r: nr, c: nc };
      setAnchor({ r: nr, c: nc });
    }
    extendFocus.current = extend;
    setEditing(false);
    ensureVisible(nr);
    const ticket = ++focusTicket.current;
    scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${nr}"][data-c="${nc}"]`)?.focus();
    requestAnimationFrame(() => {
      if (ticket !== focusTicket.current) return;
      const cell = scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${nr}"][data-c="${nc}"]`);
      if (cell && !cell.contains(document.activeElement)) cell.focus();
      if (extend) {
        const start = anchorRef.current;
        const r0 = Math.min(start.r, nr) + 1;
        const r1 = Math.max(start.r, nr) + 1;
        const c0 = Math.min(start.c, nc);
        const c1 = Math.max(start.c, nc);
        const cols = c0 === c1 ? columns[c0] : `${columns[c0]} to ${columns[c1]}`;
        onAnnounce(`Selected ${cols}, rows ${r0} to ${r1}`);
      }
    });
  };

  const commit = (value: string) => {
    const next = rows.map((row) => row.slice());
    const at = focusRef.current;
    while (next.length <= at.r) next.push(columns.map(() => ""));
    while (next[at.r].length <= at.c) next[at.r].push("");
    next[at.r][at.c] = value;
    emitChange(columns, next);
    setEditing(false);
    onAnnounce(`Updated ${columns[at.c]} row ${at.r + 1}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redoEdit();
      else undoEdit();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redoEdit();
      return;
    }
    if (editing) {
      if (e.key === "Enter") {
        e.preventDefault();
        skipBlurCommit.current = true;
        commit(draft);
        move(focusRef.current.r + 1, focusRef.current.c);
      } else if (e.key === "Escape") {
        e.preventDefault();
        skipBlurCommit.current = true;
        setEditing(false);
        const at = focusRef.current;
        scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${at.r}"][data-c="${at.c}"]`)?.focus();
      } else if (e.key === "Tab") {
        e.preventDefault();
        skipBlurCommit.current = true;
        commit(draft);
        const at = focusRef.current;
        if (!e.shiftKey && at.c < colCount - 1) move(at.r, at.c + 1);
        else if (!e.shiftKey && at.r < rowCount - 1) move(at.r + 1, 0);
        else if (e.shiftKey && at.c > 0) move(at.r, at.c - 1);
        else if (e.shiftKey && at.r > 0) move(at.r - 1, colCount - 1);
        else {
          requestAnimationFrame(() => {
            scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${at.r}"][data-c="${at.c}"]`)?.focus();
          });
        }
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(focusRef.current.r + 1, focusRef.current.c, e.shiftKey);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (focusRef.current.r === 0 && !e.shiftKey) focusHeader(focusRef.current.c);
      else move(focusRef.current.r - 1, focusRef.current.c, e.shiftKey);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      move(focusRef.current.r, focusRef.current.c + 1, e.shiftKey);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      move(focusRef.current.r, focusRef.current.c - 1, e.shiftKey);
    } else if (e.key === "Home") {
      e.preventDefault();
      move(focusRef.current.r, 0, e.shiftKey);
    } else if (e.key === "End") {
      e.preventDefault();
      move(focusRef.current.r, colCount - 1, e.shiftKey);
    } else if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      setDraft(rows[focusRef.current.r]?.[focusRef.current.c] ?? "");
      setEditing(true);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setDraft(e.key);
      setEditing(true);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      setDraft("");
      setEditing(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setLeaving(true);
      focusTicket.current += 1;
      gridRef.current?.focus();
      onAnnounce("Grid navigation paused. Press Tab to leave the grid.");
    } else if (e.key === "Tab") {
      if (leaving) {
        focusTicket.current += 1;
        return;
      }
      const at = focusRef.current;
      const lastCol = at.c === colCount - 1;
      const firstCol = at.c === 0;
      e.preventDefault();
      if (!e.shiftKey && !lastCol) move(at.r, at.c + 1);
      else if (!e.shiftKey && lastCol && at.r < rowCount - 1) move(at.r + 1, 0);
      else if (e.shiftKey && !firstCol) move(at.r, at.c - 1);
      else if (e.shiftKey && firstCol && at.r > 0) move(at.r - 1, colCount - 1);
      else if (e.shiftKey && firstCol && at.r === 0) focusHeader(colCount - 1);
    }
  };

  const onHeaderKeyDown = (e: React.KeyboardEvent, c: number) => {
    e.stopPropagation();
    if (renameCol === c) return;
    if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      focusTicket.current += 1;
      setRenameCol(c);
      setRenameDraft(columns[c] ?? "");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusHeader(c - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusHeader(c + 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      move(0, c);
    } else if (e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      if (e.key === "Home") focusHeader(0);
      else if (e.key === "End") focusHeader(colCount - 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setLeaving(true);
      focusTicket.current += 1;
      gridRef.current?.focus();
      onAnnounce("Grid navigation paused. Press Tab to leave the grid.");
    } else if (e.key === "Tab") {
      if (leaving) return;
      e.preventDefault();
      if (!e.shiftKey && c < colCount - 1) focusHeader(c + 1);
      else if (!e.shiftKey) move(0, 0);
      else if (c > 0) focusHeader(c - 1);
    }
  };

  const applyPaste = (text: string) => {
    const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l, i, arr) => !(i === arr.length - 1 && l === ""));
    const parsed = lines.map((line) => (line.includes("\t") ? line.split("\t") : line.includes(",") ? line.split(",") : [line]));
    const nextCols = columns.slice();
    const nextRows = rows.map((r) => r.slice());
    parsed.forEach((prow, i) => {
      const rr = focusRef.current.r + i;
      while (nextRows.length <= rr) nextRows.push(nextCols.map(() => ""));
      prow.forEach((val, j) => {
        const cc = focusRef.current.c + j;
        while (nextCols.length <= cc) {
          nextCols.push(`Column ${nextCols.length + 1}`);
          nextRows.forEach((row) => row.push(""));
        }
        if (!nextRows[rr]) nextRows[rr] = nextCols.map(() => "");
        nextRows[rr][cc] = val;
      });
    });
    setEditing(false);
    emitChange(nextCols, nextRows);
    onAnnounce(`Pasted ${parsed.length} row${parsed.length === 1 ? "" : "s"} starting at row ${focusRef.current.r + 1}`);
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    e.preventDefault();
    e.stopPropagation();
    applyPaste(text);
  };

  const onCopy = (e: React.ClipboardEvent) => {
    const r0 = Math.min(anchorRef.current.r, focusRef.current.r);
    const r1 = Math.max(anchorRef.current.r, focusRef.current.r);
    const c0 = Math.min(anchorRef.current.c, focusRef.current.c);
    const c1 = Math.max(anchorRef.current.c, focusRef.current.c);
    const lines: string[] = [];
    for (let r = r0; r <= r1; r++) {
      const cells: string[] = [];
      for (let c = c0; c <= c1; c++) cells.push(rows[r]?.[c] ?? "");
      lines.push(cells.join("\t"));
    }
    e.clipboardData.setData("text/plain", lines.join("\n"));
    e.preventDefault();
    const n = (r1 - r0 + 1) * (c1 - c0 + 1);
    onAnnounce(n === 1 ? `Copied ${columns[focusRef.current.c]} row ${focusRef.current.r + 1}` : `Copied ${n} cells`);
  };

  const inRange = (r: number, c: number) => {
    const r0 = Math.min(anchor.r, focus.r);
    const r1 = Math.max(anchor.r, focus.r);
    const c0 = Math.min(anchor.c, focus.c);
    const c1 = Math.max(anchor.c, focus.c);
    return r >= r0 && r <= r1 && c >= c0 && c <= c1;
  };

  const visibleRows = useMemo(() => {
    const out: number[] = [];
    for (let r = start; r < end; r++) out.push(r);
    return out;
  }, [start, end]);

  return (
    <div className="grid-shell">
      <div className="grid-toolbar">
        {leading}
        {leading ? <span className="toolbar-split" aria-hidden="true" /> : null}
        <button
          ref={resizeButtonRef}
          type="button"
          className="secondary"
          onClick={() => {
            setResizeConfirm(false);
            setResizeOpen(true);
          }}
        >
          {t("Resize")}
        </button>
      </div>
      {resizeOpen && (
        <ModalDialog labelledBy="resize-h" returnFocus={resizeButtonRef.current} onClose={() => setResizeOpen(false)}>
          <h2 id="resize-h">{t("Resize table")}</h2>
          <div className="field">
            <label htmlFor="resize-target">{t("Rows or columns")}</label>
            <select id="resize-target" value={resizeTarget} onChange={(e) => { setResizeTarget(e.target.value as "rows" | "columns"); setResizeConfirm(false); }}>
              <option value="rows">{t("Rows")}</option>
              <option value="columns">{t("Columns")}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="resize-action">{t("Add or remove")}</label>
            <select id="resize-action" value={resizeAction} onChange={(e) => { setResizeAction(e.target.value as "add" | "remove"); setResizeConfirm(false); }}>
              <option value="add">{t("Add")}</option>
              <option value="remove">{t("Remove")}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="resize-count">{t("How many")}</label>
            <input id="resize-count" inputMode="numeric" value={resizeCount} onChange={(e) => { setResizeCount(e.target.value); setResizeConfirm(false); }} />
          </div>
          {resizeConfirm && <p className="alert" role="alert">{t("Some cells that would be removed are not empty. Choose Remove again to confirm.")}</p>}
          <div className="btnrow dialog-actions">
            <button type="button" className="secondary" onClick={() => setResizeOpen(false)}>{t("Cancel")}</button>
            <button
              type="button"
              onClick={() => {
                const count = Number(resizeCount);
                if (!Number.isInteger(count) || count < 1) {
                  onAnnounce(t("Enter a whole number of at least 1."));
                  return;
                }
                if (resizeAction === "add" && resizeTarget === "rows") {
                  const next = [...rows, ...Array.from({ length: count }, () => columns.map(() => ""))];
                  emitChange(columns, next);
                  onAnnounce(`Added ${count} rows`);
                  setResizeOpen(false);
                  return;
                }
                if (resizeAction === "add" && resizeTarget === "columns") {
                  const names = Array.from({ length: count }, (_, i) => `Column ${columns.length + i + 1}`);
                  const nextRows = rows.length ? rows.map((row) => [...row, ...names.map(() => "")]) : [names.map(() => "")];
                  emitChange([...columns, ...names], nextRows);
                  onAnnounce(`Added ${count} columns`);
                  setResizeOpen(false);
                  return;
                }
                if (resizeTarget === "rows") {
                  const keep = Math.max(1, rows.length - count);
                  const removed = rows.slice(keep);
                  const nonempty = removed.some((row) => row.some((cell) => cell.trim() !== ""));
                  if (nonempty && !resizeConfirm) {
                    setResizeConfirm(true);
                    return;
                  }
                  emitChange(columns, rows.slice(0, keep));
                  onAnnounce(`Removed ${rows.length - keep} rows`);
                  setResizeOpen(false);
                  return;
                }
                const keep = Math.max(1, columns.length - count);
                const removedCols = columns.length - keep;
                const nonempty = rows.some((row) => row.slice(keep).some((cell) => cell.trim() !== ""));
                if (nonempty && !resizeConfirm) {
                  setResizeConfirm(true);
                  return;
                }
                emitChange(columns.slice(0, keep), rows.map((row) => row.slice(0, keep)));
                onAnnounce(`Removed ${removedCols} columns`);
                setResizeOpen(false);
              }}
            >
              {resizeConfirm ? t("Remove and keep going") : t("Apply")}
            </button>
          </div>
        </ModalDialog>
      )}
      <div
        ref={scrollerRef}
        className="grid-scroll"
        data-density={density}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div
          ref={gridRef}
          role="grid"
          aria-label={caption}
          aria-rowcount={rowCount}
          aria-colcount={colCount + 1}
          aria-multiselectable="true"
          tabIndex={leaving ? 0 : -1}
          className="aria-grid"
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onCopy={onCopy}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setLeaving(false);
          }}
        >
        <div className="grid-row header-row" role="row">
          <div className="grid-cell rowhead" role="columnheader">{t("#")}</div>
          {columns.map((col, c) => (
            <div
              key={col + c}
              className="grid-cell colhead"
              role="columnheader"
              lang={dataLang(col)}
              tabIndex={!leaving && headerFocus === c ? 0 : -1}
              data-hc={c}
              aria-label={t(`Column ${col}`)}
              onFocus={() => {
                setLeaving(false);
                headerFocusRef.current = c;
                setHeaderFocus(c);
              }}
              onDoubleClick={() => {
                focusTicket.current += 1;
                setRenameCol(c);
                setRenameDraft(col);
              }}
              onKeyDown={(e) => onHeaderKeyDown(e, c)}
            >
              {renameCol === c ? (
                <input
                  aria-label={t(`New name for ${col}`)}
                  value={renameDraft}
                  autoFocus
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      setRenameCol(null);
                      focusHeader(c);
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                      const name = renameDraft.trim();
                      if (!name) return;
                      const next = columns.slice();
                      next[c] = name;
                      emitChange(next, rows);
                      onAnnounce(`Renamed column to ${name}`);
                      setRenameCol(null);
                      focusHeader(c);
                    }
                  }}
                  onBlur={(e) => {
                    if (e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) return;
                    setRenameCol(null);
                  }}
                />
              ) : col}
            </div>
          ))}
        </div>
          <div className="grid-spacer" style={{ height: rowCount * rowH }}>
            {visibleRows.map((r) => (
              <div
                key={r}
                role="row"
                aria-rowindex={r + 1}
                className="grid-row"
                style={{ transform: `translateY(${r * rowH}px)` }}
              >
                <div role="rowheader" aria-colindex={1} aria-label={t(`case ${r + 1}`)} className="grid-cell rowhead">{r + 1}</div>
                {columns.map((col, c) => {
                  const selected = focus.r === r && focus.c === c;
                  const value = rows[r]?.[c] ?? "";
                  const spokenCardName = spokenCard(value);
                  const spokenValue = value === "" ? t("blank") : spokenCardName ? `${value}, ${spokenCardName}` : value;
                  return (
                    <div
                      key={c}
                      role="gridcell"
                      aria-colindex={c + 2}
                      aria-selected={inRange(r, c)}
                      aria-label={`${col}, ${spokenValue}`}
                      lang={dataLang(col)}
                      data-r={r}
                      data-c={c}
                      tabIndex={!leaving && headerFocus === null && selected ? 0 : -1}
                      className={`grid-cell${selected ? " focused" : ""}${inRange(r, c) ? " selected" : ""}`}
                      onFocus={() => {
                        setLeaving(false);
                        headerFocusRef.current = null;
                        setHeaderFocus(null);
                        if (focusRef.current.r !== r || focusRef.current.c !== c) focusTicket.current += 1;
                        focusRef.current = { r, c };
                        setFocus({ r, c });
                        if (!extendFocus.current) {
                          anchorRef.current = { r, c };
                          setAnchor({ r, c });
                        }
                        extendFocus.current = false;
                      }}
                      onClick={() => {
                        setFocus({ r, c });
                        focusRef.current = { r, c };
                        setDraft(rows[r]?.[c] ?? "");
                        setEditing(true);
                      }}
                    >
                      {selected && editing ? (
                        <input
                          aria-label={t(`Edit ${col}, row ${r + 1}`)}
                          value={draft}
                          autoFocus
                          onChange={(e) => setDraft(e.target.value)}
                          onPaste={(e) => {
                            const text = e.clipboardData.getData("text/plain");
                            if (!text.includes("\t") && !text.includes("\n")) return;
                            e.preventDefault();
                            e.stopPropagation();
                            skipBlurCommit.current = true;
                            applyPaste(text);
                          }}
                          onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "z" || e.key.toLowerCase() === "y")) {
                              e.preventDefault();
                              skipBlurCommit.current = true;
                              setEditing(false);
                              if (e.key.toLowerCase() === "y" || e.shiftKey) redoEdit();
                              else undoEdit();
                            }
                          }}
                          onBlur={() => {
                            if (skipBlurCommit.current) {
                              skipBlurCommit.current = false;
                              return;
                            }
                            commit(draft);
                          }}
                        />
                      ) : (
                        value
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="meta-line">
        {t(tableSizeLabel(rows.length, columns.length))}. {t("Arrow keys and Tab move between cells and column headers. Enter or F2 renames a focused header or edits a cell. Escape cancels an edit or a rename. To leave the grid, press Escape, then Tab.")}
      </p>
    </div>
  );
}
