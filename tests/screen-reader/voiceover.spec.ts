import { voiceOverTest as test } from "@guidepup/playwright";
import {
  flowDatasetAndGrid,
  flowDescribe,
  flowInference,
  flowMenusAndDialog,
  flowProbability,
  flowSimulation,
  flowSurvey,
} from "./flows";

test.use({ voiceOverStartOptions: { capture: true } });
test.describe.configure({ timeout: 240_000 });

test("dataset and grid", async ({ page, voiceOver }) => {
  await flowDatasetAndGrid(page, voiceOver);
});

test("menus and dialog", async ({ page, voiceOver }) => {
  await flowMenusAndDialog(page, voiceOver);
});

test("describe summary and histogram", async ({ page, voiceOver }) => {
  await flowDescribe(page, voiceOver);
});

test("probability calculator", async ({ page, voiceOver }) => {
  await flowProbability(page, voiceOver);
});

test("inference decision", async ({ page, voiceOver }) => {
  await flowInference(page, voiceOver);
});

test("simulation pause and resume", async ({ page, voiceOver }) => {
  await flowSimulation(page, voiceOver);
});

test("survey builder", async ({ page, voiceOver }) => {
  await flowSurvey(page, voiceOver);
});
