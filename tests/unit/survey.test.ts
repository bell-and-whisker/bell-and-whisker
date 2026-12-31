import { describe, expect, it } from "vitest";
import {
  canvasStudentKey,
  definitionHash,
  mergeResponses,
  rowsToCsv,
  signResponse,
  validateDefinition,
  verifyResponse,
  type SurveyDefinition,
} from "../../src/survey/survey";
import { readZip } from "../../src/survey/zip";

const def: SurveyDefinition = validateDefinition({
  format: "bw-survey",
  schemaVersion: 1,
  surveyId: "sp27-60702-v1",
  title: "Synthetic survey",
  createdAt: "2027-03-01T00:00:00Z",
  salt: "0123456789abcdeffedcba9876543210",
  questions: [
    { id: "sleep_hrs", label: "Sleep", type: "number", min: 0, max: 24, required: true },
    { id: "commute", label: "Commute", type: "choice", options: ["Drive", "Bus", "Walk/Bike", "Remote"], required: true },
  ],
});

function storedZip(files: Array<{ name: string; text: string }>): ArrayBuffer {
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
  return out.buffer;
}

describe("survey integrity", () => {
  it("signs a response and rejects a tampered answer", async () => {
    const resp = await signResponse(def, { sleep_hrs: 7.5, commute: "Drive" }, "2027-03-18T19:22:10Z");
    expect(resp.defHash).toBe(await definitionHash(def));
    expect(resp.integrity).toMatch(/^[0-9a-f]{64}$/);
    const ok = await verifyResponse(def, resp);
    expect(ok.ok).toBe(true);
    const tampered = { ...resp, answers: { ...resp.answers, sleep_hrs: 8 } };
    const bad = await verifyResponse(def, tampered);
    expect(bad.ok).toBe(false);
  });

  it("rejects an out-of-range answer and a wrong survey hash", async () => {
    const resp = await signResponse(def, { sleep_hrs: 7, commute: "Bus" });
    const range = await verifyResponse(def, { ...resp, answers: { sleep_hrs: 30, commute: "Bus" } });
    expect(range.ok).toBe(false);
    const other = await verifyResponse(def, { ...resp, defHash: "00" });
    expect(other.error).toMatch(/different version/);
  });
});

describe("survey merger", () => {
  it("reads a ZIP, keeps the latest file per Canvas prefix, strips identifiers, and flags k < 5", async () => {
    const early = await signResponse(def, { sleep_hrs: 5.5, commute: "Drive" }, "2027-03-10T00:00:00Z");
    const late = await signResponse(def, { sleep_hrs: 8.5, commute: "Bus" }, "2027-03-18T00:00:00Z");
    const varied = [
      { sleep_hrs: 6, commute: "Drive" },
      { sleep_hrs: 7, commute: "Drive" },
      { sleep_hrs: 7.5, commute: "Drive" },
      { sleep_hrs: 8, commute: "Drive" },
      { sleep_hrs: 6.5, commute: "Walk/Bike" },
      { sleep_hrs: 7, commute: "Walk/Bike" },
      { sleep_hrs: 9, commute: "Walk/Bike" },
      { sleep_hrs: 5, commute: "Walk/Bike" },
      { sleep_hrs: 8, commute: "Walk/Bike" },
      { sleep_hrs: 6, commute: "Remote" },
    ];
    const others = [];
    for (let i = 0; i < varied.length; i++) {
      others.push(await signResponse(def, varied[i], `2027-03-${String(10 + i).padStart(2, "0")}T12:00:00Z`));
    }
    const files = [
      { name: "studentone_111_222_response.bw-resp.json", text: JSON.stringify(early) },
      { name: "studentone_111_333_response.bw-resp.json", text: JSON.stringify(late) },
      ...others.map((r, i) => ({ name: `student${i + 2}_20${i}_30${i}_response.bw-resp.json`, text: JSON.stringify(r) })),
      { name: "broken_444_555_response.bw-resp.json", text: "{not json" },
    ];
    const entries = await readZip(storedZip(files));
    expect(entries).toHaveLength(files.length);
    const merged = await mergeResponses(def, files);
    expect(merged.accepted).toBe(11);
    expect(merged.duplicatesDropped).toBe(1);
    expect(merged.rejected).toHaveLength(1);
    const kept = merged.rows.find((r) => r.sleep_hrs === 8.5);
    expect(kept?.commute).toBe("Bus");
    expect(merged.rows.some((r) => r.sleep_hrs === 5.5)).toBe(false);
    expect(new Set(merged.rows.map((r) => r.commute)).size).toBeGreaterThan(2);
    const csv = rowsToCsv(merged.columns, merged.rows);
    expect(csv).not.toMatch(/studentone|111|222/);
    expect(merged.kFlags.some((f) => f.includes("Bus"))).toBe(true);
    expect(merged.kFlags.some((f) => f.includes("Remote"))).toBe(true);
    expect(canvasStudentKey("studentone_111_222_response.bw-resp.json")).toBe("studentone");
  });
});
