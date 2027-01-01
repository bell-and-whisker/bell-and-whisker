import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";

function storedZip(files: Array<{ name: string; text: string }>): Buffer {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = enc.encode(file.name);
    const data = enc.encode(file.text);
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let p = 0;
  for (const part of [...locals, ...centrals, eocd]) {
    out.set(part, p);
    p += part.length;
  }
  return Buffer.from(out);
}

async function downloadText(page: Page, click: () => Promise<void>): Promise<string> {
  const pending = page.waitForEvent("download");
  await click();
  const download = await pending;
  const path = await download.path();
  if (!path) throw new Error("Download path missing");
  return readFileSync(path, "utf8");
}

test("survey rehearsal builds, collects synthetic responses, and merges a Canvas-style ZIP", async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    delete (window as unknown as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await page.getByLabel("Survey id").fill("rehearsal-synth");
  await page.getByLabel("Survey title").fill("Synthetic rehearsal survey");
  const definition = await downloadText(page, () => page.getByRole("button", { name: "Export survey definition" }).click());
  const def = JSON.parse(definition) as { surveyId: string; salt: string };
  expect(def.surveyId).toBe("rehearsal-synth");
  expect(def.salt).toMatch(/^[0-9a-f]+$/);
  expect(definition).not.toMatch(/student|canvas id/i);

  const students = [
    { file: "alexsynthetic_101_201_response.bw-resp.json", sleep: "7", commute: "Drive" },
    { file: "blakesynthetic_102_202_response.bw-resp.json", sleep: "6.5", commute: "Drive" },
    { file: "caseysynthetic_103_203_response.bw-resp.json", sleep: "8", commute: "Drive" },
    { file: "drewsynthetic_104_204_response.bw-resp.json", sleep: "7.5", commute: "Drive" },
    { file: "edensynthetic_105_205_response.bw-resp.json", sleep: "6", commute: "Drive" },
    { file: "finsynthetic_106_206_response.bw-resp.json", sleep: "8.5", commute: "Bus" },
    { file: "finsynthetic_106_299_response.bw-resp.json", sleep: "9", commute: "Walk/Bike" },
  ];

  const responses: Array<{ name: string; text: string }> = [];
  for (const student of students) {
    await page.goto("/");
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
    await page.getByRole("tab", { name: "Take survey" }).click();
    await page.getByLabel("Open a survey definition").setInputFiles({
      name: "rehearsal-synth.bw-survey.json",
      mimeType: "application/json",
      buffer: Buffer.from(definition),
    });
    await page.getByLabel(/Typical hours of sleep/).fill(student.sleep);
    await page.getByLabel(/Primary commute mode/).selectOption(student.commute);
    const text = await downloadText(page, () => page.getByRole("button", { name: "Download response file" }).click());
    const parsed = JSON.parse(text) as { integrity: string; answers: Record<string, string | number> };
    expect(parsed.integrity).toMatch(/^[0-9a-f]{64}$/);
    expect(text).not.toContain(student.file.split("_")[0]);
    responses.push({ name: student.file, text });
  }

  const tampered = JSON.parse(responses[0].text) as { answers: Record<string, string | number>; integrity: string };
  tampered.answers.sleep_hrs = 3;
  const zipFiles = [
    ...responses.map((r, i) => (i === 0 ? { name: r.name, text: JSON.stringify(tampered) } : r)),
    { name: "broken_107_207_response.bw-resp.json", text: "{not json" },
  ];

  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Survey Builder & Merger (legacy)" }).click();
  await page.getByRole("tab", { name: "Merge submissions" }).click();
  await page.getByLabel("Survey definition").setInputFiles({
    name: "rehearsal-synth.bw-survey.json",
    mimeType: "application/json",
    buffer: Buffer.from(definition),
  });
  await page.getByLabel("Canvas submissions ZIP").setInputFiles({
    name: "canvas-submissions.zip",
    mimeType: "application/zip",
    buffer: storedZip(zipFiles),
  });

  await expect(page.getByText(/Accepted 5/)).toBeVisible();
  await expect(page.getByText(/Rejected 2/)).toBeVisible();
  await expect(page.getByText(/Integrity tag does not match/)).toBeVisible();
  await expect(page.getByText(/fewer than 5/).first()).toBeVisible();
  await expect(page.getByText(/commute = Walk\/Bike has 1/)).toBeVisible();
  const preview = page.getByRole("table", { name: "Anonymized responses" });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("Walk/Bike");
  await expect(preview).not.toContainText("alexsynthetic");
  await expect(preview).not.toContainText("finsynthetic");
  await expect(page.getByText(/Your instructor sees who submitted/)).toBeVisible();
  expect(students.map((s) => s.file).join(" ")).toMatch(/alexsynthetic/);
});
