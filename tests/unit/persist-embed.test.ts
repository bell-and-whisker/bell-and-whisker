import { describe, expect, it } from "vitest";
import { DownloadBlockedError } from "../../src/workspace/persist";

describe("embed download fallback", () => {
  it("explains that a blocked download needs a new tab or a copy", () => {
    const err = new DownloadBlockedError("bell-and-whisker.csv", "a,b\n1,2\n");
    expect(err.message).toMatch(/Downloads are blocked/);
    expect(err.message).toMatch(/new tab/);
    expect(err.fileName).toBe("bell-and-whisker.csv");
  });
});
