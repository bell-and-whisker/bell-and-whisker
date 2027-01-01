export function tableSizeLabel(rows: number, columns: number): string {
  const rowWord = rows === 1 ? "row" : "rows";
  const columnWord = columns === 1 ? "column" : "columns";
  return `${rows.toLocaleString()} ${rowWord}, ${columns.toLocaleString()} ${columnWord}`;
}

/** Live regions are spoken as sentences, so a trailing period becomes a double period. */
export function statusSpeech(message: string): string {
  return message.trim().replace(/\.+$/g, "");
}

export function spokenProbability(text: string): string {
  let spoken = text;
  spoken = spoken.replace(/P\((\d+(?:\.\d+)?) ≤ X ≤ (\d+(?:\.\d+)?)\)/g, "P of X between $1 and $2");
  spoken = spoken.replace(/P\(X < ([^)]+) or X > ([^)]+)\)/g, "P of X less than $1 or greater than $2");
  spoken = spoken.replace(/P\(X ≤ ([^)]+) or X ≥ ([^)]+)\)/g, "P of X less than or equal to $1 or greater than or equal to $2");
  spoken = spoken.replace(/P\(X ≤ ([^)]+)\)/g, "P of X less than or equal to $1");
  spoken = spoken.replace(/P\(X < ([^)]+)\)/g, "P of X less than $1");
  spoken = spoken.replace(/P\(X ≥ ([^)]+)\)/g, "P of X greater than or equal to $1");
  spoken = spoken.replace(/P\(X > ([^)]+)\)/g, "P of X greater than $1");
  spoken = spoken.replace(/P\(X = ([^)]+)\)/g, "P of X equals $1");
  spoken = spoken.replace(/P\(X ≤ k\)/g, "P of X less than or equal to k");
  spoken = spoken.replace(/ = /g, " equals ");
  spoken = spoken.replace(/≥/g, " greater than or equal to ");
  spoken = spoken.replace(/≤/g, " less than or equal to ");
  return spoken.replace(/\s+/g, " ").trim();
}
