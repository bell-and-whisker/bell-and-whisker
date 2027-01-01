import { nvdaTest as test } from "@guidepup/playwright";
import {
  flowDatasetAndGrid,
  flowDescribe,
  flowInference,
  flowMenusAndDialog,
  flowProbability,
  flowSimulation,
  flowSurvey,
} from "./flows";

test.use({ nvdaStartOptions: { capture: true } });
test.describe.configure({ timeout: 180_000 });

test("dataset and grid", async ({ page, nvda }) => {
  await flowDatasetAndGrid(page, nvda);
});

test("menus and dialog", async ({ page, nvda }) => {
  await flowMenusAndDialog(page, nvda);
});

test("describe summary and histogram", async ({ page, nvda }) => {
  await flowDescribe(page, nvda);
});

test("probability calculator", async ({ page, nvda }) => {
  await flowProbability(page, nvda);
});

test("inference decision", async ({ page, nvda }) => {
  await flowInference(page, nvda);
});

test("simulation pause and resume", async ({ page, nvda }) => {
  await flowSimulation(page, nvda);
});

test("survey builder", async ({ page, nvda }) => {
  await flowSurvey(page, nvda);
});
