import { test, expect } from "@playwright/test";
import { expectNoAxeViolations } from "./helpers";

test("Spanish mode loads on selection, sets lang, and shows the review banner", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Workspace", exact: true }).click();
  await page.getByRole("menuitem", { name: "Spanish mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("button", { name: "Describir", exact: true })).toBeVisible();
  await expect(page.getByText("Traducción en revisión: esta versión en español aún no ha sido revisada por una persona.")).toBeVisible();
  await expect(page.getByText("Translation under review: this Spanish version has not yet been reviewed by a person.")).toBeAttached();
  await expectNoAxeViolations(page, "Spanish mode");
  await page.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(page.getByText("Traducción en revisión: esta versión en español aún no ha sido revisada por una persona.")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByText("Traducción en revisión: esta versión en español aún no ha sido revisada por una persona.")).toBeVisible();
});
