import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export function transcriptDir(): string {
  const reader = process.env.SR_READER ?? "screen-reader";
  const browser = process.env.SR_BROWSER ?? "browser";
  return path.join("screen-reader-transcripts", `${reader}-${browser}`);
}

export function writeTranscript(flow: string, phrases: string[], notes: string[] = []) {
  const dir = transcriptDir();
  mkdirSync(dir, { recursive: true });
  const body = [
    `# ${flow}`,
    "",
    `- Screen reader: ${process.env.SR_READER ?? "unknown"}`,
    `- Browser: ${process.env.SR_BROWSER ?? "unknown"}`,
    `- Phrases: ${phrases.length}`,
    "",
    ...notes.map((note) => `- ${note}`),
    notes.length ? "" : "",
    "## Spoken phrases",
    "",
    ...phrases.map((phrase, index) => `${index + 1}. ${phrase}`),
    "",
  ].join("\n");
  writeFileSync(path.join(dir, `${flow}.md`), body);
}

export function heard(phrases: string[], pattern: RegExp): boolean {
  return pattern.test(phrases.join("\n"));
}
