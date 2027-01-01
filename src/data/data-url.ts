/** Versioned `?data=` format for course IDs and MyOpenMath inline tables. */

export const DATA_URL_VERSION = 1;

export interface DataTable {
  columns: string[];
  rows: string[][];
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isDatasetId(value: string): boolean {
  return ID.test(value) && !value.startsWith("v1");
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes.slice()]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes.slice()]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function splitCols(spec: string): DataTable {
  const parts = spec.split("|").map((part) => part.trim()).filter(Boolean);
  const columns: string[] = [];
  const series: string[][] = [];
  for (const part of parts) {
    const idx = part.indexOf(":");
    if (idx < 0) throw new Error("Each column needs a name and values, as Name:1,2,3.");
    const name = part.slice(0, idx).trim();
    if (!name) throw new Error("Each column needs a name.");
    columns.push(name);
    series.push(part.slice(idx + 1).split(",").map((value) => value.trim()));
  }
  if (!columns.length) throw new Error("Enter at least one named column.");
  const n = Math.max(...series.map((values) => values.length));
  const rows = Array.from({ length: n }, (_, i) => series.map((values) => values[i] ?? ""));
  return { columns, rows };
}

function tableFromJson(text: string): DataTable {
  const parsed = JSON.parse(text) as { columns?: unknown; rows?: unknown };
  if (!Array.isArray(parsed.columns) || !parsed.columns.every((name) => typeof name === "string" && name)) {
    throw new Error("The data link is missing column names.");
  }
  if (!Array.isArray(parsed.rows) || !parsed.rows.every((row) => Array.isArray(row))) {
    throw new Error("The data link is missing rows.");
  }
  const columns = parsed.columns as string[];
  const rows = parsed.rows as unknown[][];
  return {
    columns,
    rows: rows.map((row) => columns.map((_, i) => String(row[i] ?? ""))),
  };
}

/** Parse a versioned `data` value. Returns null when the value is a legacy list or a dataset id. */
export async function parseVersionedData(raw: string): Promise<DataTable | null> {
  if (raw.startsWith("v1.cols.")) return splitCols(raw.slice("v1.cols.".length));
  if (raw.startsWith("v1.counts.")) return splitCols(raw.slice("v1.counts.".length));
  if (raw.startsWith("v1.t.")) return tableFromJson(new TextDecoder().decode(base64UrlDecode(raw.slice("v1.t.".length))));
  if (raw.startsWith("v1.z.")) {
    const inflated = await inflateRaw(base64UrlDecode(raw.slice("v1.z.".length)));
    return tableFromJson(new TextDecoder().decode(inflated));
  }
  if (raw.startsWith("v1.b.")) {
    const inflated = await inflateRaw(base64UrlDecode(raw.slice("v1.b.".length)));
    return decodeBinaryTable(inflated);
  }
  if (raw.startsWith("v1.")) throw new Error("This data link uses a version that this app does not read.");
  return null;
}

export function encodeNamedColumns(table: DataTable): string {
  const spec = table.columns.map((name, index) => `${name}:${table.rows.map((row) => row[index] ?? "").join(",")}`).join("|");
  return `v1.cols.${spec}`;
}

function writeBytes(chunks: number[], bytes: Uint8Array) {
  if (bytes.length > 255) throw new Error("A compact data value is longer than 255 bytes.");
  chunks.push(bytes.length, ...bytes);
}

function encodeBinaryTable(table: DataTable): Uint8Array {
  if (table.columns.length > 255 || table.rows.length > 65535) throw new Error("This table is too large for a compact data link.");
  const chunks: number[] = [table.columns.length, table.rows.length & 255, table.rows.length >> 8];
  const encoder = new TextEncoder();
  for (let c = 0; c < table.columns.length; c++) {
    writeBytes(chunks, encoder.encode(table.columns[c]!));
    const values = table.rows.map((row) => row[c] ?? "");
    const unique = [...new Set(values)];
    if (unique.length <= 255 && unique.length * 2 < values.length) {
      chunks.push(1, unique.length);
      const index = new Map(unique.map((value, i) => [value, i]));
      for (const value of unique) writeBytes(chunks, encoder.encode(value));
      for (const value of values) chunks.push(index.get(value)!);
    } else {
      chunks.push(0);
      for (const value of values) writeBytes(chunks, encoder.encode(value));
    }
  }
  return Uint8Array.from(chunks);
}

function decodeBinaryTable(bytes: Uint8Array): DataTable {
  let offset = 0;
  const read = () => {
    const value = bytes[offset];
    if (value === undefined) throw new Error("The compact data link ended early.");
    offset += 1;
    return value;
  };
  const readText = () => {
    const length = read();
    const slice = bytes.slice(offset, offset + length);
    if (slice.length !== length) throw new Error("The compact data link ended early.");
    offset += length;
    return new TextDecoder().decode(slice);
  };
  const ncols = read();
  const nrows = read() | (read() << 8);
  const columns: string[] = [];
  const series: string[][] = [];
  for (let c = 0; c < ncols; c++) {
    columns.push(readText());
    const kind = read();
    if (kind === 1) {
      const size = read();
      const dict = Array.from({ length: size }, () => readText());
      series.push(Array.from({ length: nrows }, () => dict[read()] ?? ""));
    } else if (kind === 0) {
      series.push(Array.from({ length: nrows }, () => readText()));
    } else {
      throw new Error("The compact data link uses an unknown column type.");
    }
  }
  const rows = Array.from({ length: nrows }, (_, r) => series.map((values) => values[r] ?? ""));
  return { columns, rows };
}

export async function encodeCompactTable(table: DataTable): Promise<string> {
  const packed = await deflateRaw(encodeBinaryTable(table));
  return `v1.b.${base64UrlEncode(packed)}`;
}

export async function encodeJsonTable(table: DataTable): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify({ v: DATA_URL_VERSION, columns: table.columns, rows: table.rows }));
  const packed = await deflateRaw(json);
  return `v1.z.${base64UrlEncode(packed)}`;
}
