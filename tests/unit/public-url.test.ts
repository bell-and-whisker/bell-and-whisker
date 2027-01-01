import { describe, expect, it } from "vitest";
import { publicPageUrl } from "../../src/public-url";

describe("public URLs", () => {
  it("writes production share links on the custom domain", () => {
    expect(publicPageUrl("", "#state=abc", { hostname: "bell-and-whisker.github.io", origin: "https://bell-and-whisker.github.io", pathname: "/bell-and-whisker/" }))
      .toBe("https://bellandwhisker.com/#state=abc");
  });

  it("keeps local links on the development origin", () => {
    expect(publicPageUrl("?data=weekday-sleep-hours", "", { hostname: "127.0.0.1", origin: "http://127.0.0.1:4173", pathname: "/" }))
      .toBe("http://127.0.0.1:4173/?data=weekday-sleep-hours");
  });
});
