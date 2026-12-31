import { describe, expect, it } from "vitest";
import { decodeShareState, encodeShareState } from "../../src/workspace/persist";

describe("share links", () => {
  it("round-trips a small table through #state encoding", async () => {
    const columns = ["Hours", "Score"];
    const rows = [["1", "70"], ["2", "80"]];
    const token = await encodeShareState(columns, rows);
    expect(token.startsWith("z.") || token.startsWith("j.")).toBe(true);
    const back = await decodeShareState(token);
    expect(back).toEqual({ columns, rows });
  });
});
