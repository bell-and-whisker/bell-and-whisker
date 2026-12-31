import { test, expect } from "@playwright/test";
import { encodeShareState } from "../../src/workspace/persist";
import { expectNoAxeViolations, expectNoPageOverflow } from "./helpers";

test("saving and install help pages pass axe and keyboard close", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Help: Saving a File" }).click();
  await expect(page.getByRole("dialog", { name: "Help: Saving a File" })).toBeVisible();
  await expect(page.getByText(/Google Drive, then My Drive/)).toBeVisible();
  await expectNoAxeViolations(page, "saving help");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Help: Installing the App" }).click();
  await expect(page.getByRole("heading", { name: "Installing is optional" })).toBeVisible();
  await expectNoAxeViolations(page, "install help");
});

test("a share link restores a small table", async ({ page }) => {
  await page.goto("/?cols=Hours:1,2|Score:70,80");
  await expect(page.getByRole("grid")).toBeVisible();
  const token = await encodeShareState(["Hours", "Score"], [["1", "70"], ["2", "80"]]);
  await page.goto(`/#state=${token}`);
  await expect(page.getByRole("heading", { name: "Dataset: Shared table" })).toBeVisible();
  await expect(page.getByRole("grid")).toBeVisible();
});

test("help pages reflow at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Help: Saving a File" }).click();
  await expectNoPageOverflow(page);
  await expectNoAxeViolations(page, "saving help 320");
});
