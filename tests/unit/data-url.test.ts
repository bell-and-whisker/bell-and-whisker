import { describe, expect, it } from "vitest";
import { encodeCompactTable, encodeJsonTable, encodeNamedColumns, isDatasetId, parseVersionedData } from "../../src/data/data-url";
import manifest from "../../public/datasets/manifest.json";

describe("versioned data URLs", () => {
  it("reads named columns, two-variable tables, and categorical counts", async () => {
    await expect(parseVersionedData("v1.cols.Hours:1,2,3|Score:65,70,78")).resolves.toEqual({
      columns: ["Hours", "Score"],
      rows: [["1", "65"], ["2", "70"], ["3", "78"]],
    });
    await expect(parseVersionedData("v1.counts.Hand:Left,Right|Count:40,12")).resolves.toEqual({
      columns: ["Hand", "Count"],
      rows: [["Left", "40"], ["Right", "12"]],
    });
  });

  it("round-trips a compact table and keeps a long lab table short enough for a URL", async () => {
    const table = {
      columns: ["Year", "CO2"],
      rows: Array.from({ length: 824 }, (_, i) => [String(1958 + Math.floor(i / 12)), String(310 + (i % 12))]),
    };
    const encoded = await encodeCompactTable(table);
    expect(encoded.startsWith("v1.b.")).toBe(true);
    expect(encoded.length).toBeLessThan(1800);
    await expect(parseVersionedData(encoded)).resolves.toEqual(table);
    const jsonForm = await encodeJsonTable(table);
    await expect(parseVersionedData(jsonForm)).resolves.toEqual(table);
    expect(encodeNamedColumns({ columns: ["x"], rows: [["1"], ["2"]] })).toBe("v1.cols.x:1,2");
  });

  it("treats course slugs as permanent dataset IDs", () => {
    const ids = manifest.datasets.filter((entry) => !entry.replacedBy && !entry.benchmark).map((entry) => entry.slug);
    expect(ids.length).toBeGreaterThanOrEqual(24);
    for (const id of ids) expect(isDatasetId(id)).toBe(true);
    expect(isDatasetId("12,15,9")).toBe(false);
  });
});
