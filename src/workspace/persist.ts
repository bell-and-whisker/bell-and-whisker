const DB = "bell-and-whisker";
const STORE = "workspace";

export interface SavedTable {
  columns: string[];
  rows: string[][];
  datasetName: string;
  datasetSlug?: string;
}

export interface SavedWorkspace {
  columns: string[];
  rows: string[][];
  datasetName: string;
  savedAt: string;
  tables?: SavedTable[];
  activeTable?: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      if (typeof indexedDB === "undefined" || !indexedDB) {
        reject(new Error("Browser storage is unavailable."));
        return;
      }
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Browser storage is unavailable."));
    } catch (err) {
      reject(err instanceof Error ? err : new Error("Browser storage is unavailable."));
    }
  });
}

export async function storageAvailable(): Promise<boolean> {
  try {
    const db = await openDb();
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function saveWorkspace(data: SavedWorkspace): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(data, "current");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadWorkspace(): Promise<SavedWorkspace | null> {
  const db = await openDb();
  const value = await new Promise<SavedWorkspace | null>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get("current");
    req.onsuccess = () => resolve((req.result as SavedWorkspace) ?? null);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return value;
}

export async function encodeShareState(columns: string[], rows: string[][]): Promise<string> {
  const json = JSON.stringify({ columns, rows });
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream !== "undefined") {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const stream = new Blob([copy.buffer]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const packed = new Uint8Array(await new Response(stream).arrayBuffer());
    return `z.${base64Url(packed)}`;
  }
  return `j.${base64Url(bytes)}`;
}

export async function decodeShareState(token: string): Promise<{ columns: string[]; rows: string[][] }> {
  const kind = token.slice(0, 2);
  const raw = base64UrlDecode(token.slice(2));
  let bytes = raw;
  if (kind === "z.") {
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { columns: string[]; rows: string[][] };
  if (!Array.isArray(parsed.columns) || !Array.isArray(parsed.rows)) throw new Error("The share link does not contain a data table.");
  return parsed;
}

function base64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(text: string): Uint8Array {
  const pad = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(pad + "===".slice((pad.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export class DownloadBlockedError extends Error {
  readonly fileName: string;
  readonly text: string;
  constructor(fileName: string, text: string) {
    super("Downloads are blocked in this embedded page. Open Bell and Whisker in a new tab to save the file, or copy the text below.");
    this.name = "DownloadBlockedError";
    this.fileName = fileName;
    this.text = text;
  }
}

export function downloadsBlocked(): boolean {
  try {
    if (window.self === window.top) return false;
    const frame = window.frameElement as HTMLIFrameElement | null;
    if (!frame) return false;
    return frame.hasAttribute("sandbox") && !frame.sandbox.contains("allow-downloads");
  } catch {
    return false;
  }
}

export async function saveTextFile(name: string, text: string, mime: string): Promise<"picker" | "download"> {
  if (downloadsBlocked()) throw new DownloadBlockedError(name, text);
  const w = window as unknown as {
    showSaveFilePicker?: (opts: { suggestedName: string; types: Array<{ description: string; accept: Record<string, string[]> }> }) => Promise<{
      createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };
  if (w.showSaveFilePicker) {
    const ext = name.includes(".") ? `.${name.split(".").pop()}` : ".txt";
    const handle = await w.showSaveFilePicker({
      suggestedName: name,
      types: [{ description: name, accept: { [mime]: [ext] } }],
    });
    const writable = await handle.createWritable();
    await writable.write(text);
    await writable.close();
    return "picker";
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  return "download";
}
