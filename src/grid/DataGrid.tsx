import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { tableSizeLabel } from "../ui/a11y-text";
import { spokenCard } from "../stats/card-speech";
import { t } from "../i18n/runtime";
import { dataLang } from "../i18n/Phrase";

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
  const rowH = density === "comfortable" ? 44 : 28;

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

  const move = (r: number, c: number, extend = false) => {
    const nr = Math.max(0, Math.min(rowCount - 1, r));
    const nc = Math.max(0, Math.min(colCount - 1, c));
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
    requestAnimationFrame(() => {
      if (ticket !== focusTicket.current) return;
      const cell = scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${nr}"][data-c="${nc}"]`);
      cell?.focus();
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
    onChange(columns, next);
    setEditing(false);
    onAnnounce(`Updated ${columns[at.c]} row ${at.r + 1}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (editing) {
      if (e.key === "Enter") {
        e.preventDefault();
        commit(draft);
        move(focusRef.current.r + 1, focusRef.current.c);
      } else if (e.key === "Escape") {
        e.preventDefault();
        skipBlurCommit.current = true;
        setEditing(false);
        const at = focusRef.current;
        requestAnimationFrame(() => {
          scrollerRef.current?.querySelector<HTMLElement>(`[data-r="${at.r}"][data-c="${at.c}"]`)?.focus();
        });
      } else if (e.key === "Tab") {
        e.preventDefault();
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
      move(focusRef.current.r - 1, focusRef.current.c, e.shiftKey);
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
    }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    e.preventDefault();
    const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l, i, arr) => !(i === arr.length - 1 && l === ""));
    const parsed = lines.map((line) => (line.includes("\t") ? line.split("\t") : line.split(",")));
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
        nextRows[rr][cc] = val;
      });
    });
    onChange(nextCols, nextRows);
    onAnnounce(`Pasted ${parsed.length} row${parsed.length === 1 ? "" : "s"} starting at row ${focusRef.current.r + 1}`);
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
          type="button"
          className="secondary"
          onClick={() => {
            const name = `Column ${columns.length + 1}`;
            const nextRows = rows.length ? rows.map((r) => [...r, ""]) : [[""]];
            onChange([...columns, name], nextRows);
            onAnnounce(`Added column ${name}`);
            requestAnimationFrame(() => {
              const cell = scrollerRef.current?.querySelector<HTMLElement>(`[data-r="0"][data-c="${columns.length}"]`);
              cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
            });
          }}
        >
          <span aria-hidden="true">{t("+ Col")}</span>
          <span className="sr-only">{t("Add column")}</span>
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            onChange(columns, [...rows, columns.map(() => "")]);
            onAnnounce(`Added row ${rows.length + 1}`);
          }}
        >
          <span aria-hidden="true">{t("+ Row")}</span>
          <span className="sr-only">{t("Add row")}</span>
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setRenameCol(focus.c);
            setRenameDraft(columns[focus.c] ?? "");
          }}
        >
          <span aria-hidden="true">{t("Rename")}</span>
          <span className="sr-only">{t("Rename column")}</span>
        </button>
      </div>
      {renameCol !== null && (
        <form
          className="rename-form"
          onSubmit={(e) => {
            e.preventDefault();
            const name = renameDraft.trim();
            if (!name) return;
            const next = columns.slice();
            next[renameCol] = name;
            onChange(next, rows);
            onAnnounce(`Renamed column to ${name}`);
            setRenameCol(null);
          }}
        >
          <label htmlFor="rename-col">New name for {columns[renameCol]}</label>
          <input id="rename-col" value={renameDraft} onChange={(e) => setRenameDraft(e.target.value)} />
          <button type="submit">Save name</button>
          <button type="button" className="secondary" onClick={() => setRenameCol(null)}>Cancel</button>
        </form>
      )}
      <div
        ref={scrollerRef}
        className="grid-scroll"
        data-density={density}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <div className="grid-row header-row" aria-hidden="true">
          <div className="grid-cell rowhead">{t("#")}</div>
          {columns.map((col, c) => (
            <div key={col + c} className="grid-cell colhead" lang={dataLang(col)}>
              {col}
            </div>
          ))}
        </div>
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
                      tabIndex={!leaving && selected ? 0 : -1}
                      className={`grid-cell${selected ? " focused" : ""}${inRange(r, c) ? " selected" : ""}`}
                      onFocus={() => {
                        setLeaving(false);
                        focusTicket.current += 1;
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
        {t(tableSizeLabel(rows.length, columns.length))}. {t("Arrow keys and Tab move between cells. Enter or F2 edits. Escape cancels an edit. To leave the grid, press Escape, then Tab.")}
      </p>
    </div>
  );
}
