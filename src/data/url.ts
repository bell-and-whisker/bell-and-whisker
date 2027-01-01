export interface UrlState {
  dataset?: string;
  data?: string;
  name?: string;
  cols?: string;
  catalog?: boolean;
  proc?: string;
  x?: string;
  y?: string;
  present?: boolean;
  projector?: boolean;
  embed?: boolean;
}

export function readUrlState(search = window.location.search): UrlState {
  const q = new URLSearchParams(search);
  return {
    dataset: q.get("dataset") ?? undefined,
    data: q.get("data") ?? undefined,
    name: q.get("name") ?? undefined,
    cols: q.get("cols") ?? undefined,
    catalog: q.get("catalog") === "1",
    proc: q.get("proc") ?? undefined,
    x: q.get("x") ?? undefined,
    y: q.get("y") ?? undefined,
    present: q.get("present") === "1",
    projector: q.get("projector") === "1",
    embed: q.get("embed") === "1",
  };
}

export function parseInlineData(state: UrlState): { columns: string[]; rows: string[][] } | null {
  if (state.cols) {
    const parts = state.cols.split("|").map((p) => p.trim()).filter(Boolean);
    const columns: string[] = [];
    const series: string[][] = [];
    for (const part of parts) {
      const idx = part.indexOf(":");
      if (idx < 0) continue;
      const name = part.slice(0, idx).trim() || `Column ${columns.length + 1}`;
      const values = part.slice(idx + 1).split(",").map((v) => v.trim());
      columns.push(name);
      series.push(values);
    }
    if (columns.length === 0) return null;
    const n = Math.max(...series.map((s) => s.length));
    const rows = Array.from({ length: n }, (_, i) => series.map((s) => s[i] ?? ""));
    return { columns, rows };
  }
  if (state.data && !state.data.startsWith("v1.") && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(state.data)) {
    const values = state.data.split(",").map((v) => v.trim());
    const name = state.name?.trim() || "Values";
    return { columns: [name], rows: values.map((v) => [v]) };
  }
  return null;
}

export function buildShareQuery(opts: {
  dataset?: string;
  proc?: string;
  x?: string;
  y?: string;
}): string {
  const q = new URLSearchParams();
  if (opts.dataset) q.set("dataset", opts.dataset);
  if (opts.proc) q.set("proc", opts.proc);
  if (opts.x) q.set("x", opts.x);
  if (opts.y) q.set("y", opts.y);
  const s = q.toString();
  return s ? `?${s}` : "";
}
