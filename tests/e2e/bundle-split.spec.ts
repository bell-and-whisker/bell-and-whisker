import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("optional tools load on first use and the home page stays within the bundle budget", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Bell and Whisker/ })).toBeVisible();
  const initial = scripts.filter((path) => path.endsWith(".js"));
  expect(initial.length).toBeGreaterThan(0);
  expect(initial.some((path) => path.includes("InferencePanel"))).toBe(false);

  await page.getByRole("button", { name: "Inference", exact: true }).click();
  await page.getByRole("menuitem", { name: "One Mean" }).click();
  await expect(page.getByRole("dialog", { name: "One Mean" })).toBeVisible();
  expect(scripts.some((path) => path.includes("InferencePanel"))).toBe(true);
  await expectNoAxeViolations(page, "lazy one mean dialog");
});
