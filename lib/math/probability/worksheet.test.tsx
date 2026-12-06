import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_PROBABILITY_SETTINGS, PROBABILITY_LEVELS, PROBABILITY_MODES, generateProbabilityWorksheet, gradeProbabilityTask, gradeProbabilityWorksheet, normalizeProbabilitySettings, probabilityExpected, probabilityMatches, probabilityOutcomes, probabilityTaskPrompt, readProbabilityAnswer, sanitizeProbabilityWorksheet, type ProbabilityTask } from "./worksheet";
import { PROBABILITY_ANSWER_FORMATS, probabilityAnswerFormat, probabilityAnswerParts } from "./answerFormat";
import { probabilityFullPageCounts, probabilityPrintPages } from "./printLayout";
import { getAssignmentDerivedState } from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/assignmentDerivedState";
import { mathEditorHref } from "../editor";
const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/probability/ProbabilityWorksheetView").default as typeof import("@/components/generators/math/probability/ProbabilityWorksheetView").default;
function seeded(seed: number) { return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }; }
const bag: ProbabilityTask = { id: "known", type: "probability", level: "easy", experiment: { kind: "bag", counts: [3, 2, 5] }, other: null, event: [0], sum: null, replacement: true };
test("known probabilities, classifications and comparisons use exact ratios", () => {
  assert.deepEqual(probabilityOutcomes(bag), { favourable: 3, total: 10 });
  assert.equal(probabilityExpected(bag).value, "3/10");
  for (const [event, expected] of [[[], "impossible"], [[0], "possible"], [[0, 1, 2], "certain"]] as const) assert.equal(probabilityExpected({ ...bag, type: "classify", event: [...event] }).value, expected);
  assert.equal(probabilityExpected({ ...bag, type: "classify", level: "medium", event: [2] }).value, "even");
  assert.equal(probabilityExpected({ ...bag, type: "classify", level: "hard" }).value, "unlikely");
  const compare = { ...bag, type: "compare" as const, other: { kind: "bag" as const, counts: [6, 4, 10] } };
  assert.equal(probabilityExpected(compare).value, "equal");
  assert.equal(probabilityExpected({ ...compare, other: { kind: "bag", counts: [1, 1, 0] } }).value, "B");
  assert.equal(probabilityExpected({ ...compare, other: { kind: "bag", counts: [1, 9, 0] } }).value, "A");
});
test("two trials count ordered equally likely outcomes, including without replacement", () => {
  assert.deepEqual(probabilityOutcomes({ ...bag, type: "compound", event: [0, 0] }), { favourable: 9, total: 100 });
  assert.deepEqual(probabilityOutcomes({ ...bag, type: "compound", event: [0, 0], replacement: false }), { favourable: 6, total: 90 });
  assert.deepEqual(probabilityOutcomes({ ...bag, type: "compound", event: [0, 1], replacement: false }), { favourable: 6, total: 90 });
  for (let sum = 2; sum <= 12; sum++) assert.equal(probabilityOutcomes({ ...bag, type: "compound", experiment: { kind: "die", counts: [1, 1, 1, 1, 1, 1] }, event: [], sum }).favourable, 6 - Math.abs(7 - sum));
});
test("grading accepts equivalent fractions, decimal commas and explicitly rounded answers", () => {
  for (const answer of ["3/10", "6 / 20", "0,3", "0.30", "30%", "30,00 %"]) assert.equal(probabilityMatches(answer, 3, 10), true, answer);
  for (const answer of ["0.33", "33.33%", "0,333333"]) assert.equal(probabilityMatches(answer, 1, 3), true, answer);
  for (const answer of ["0.34", "0.3", "33%", "1/0", "-1/3", "3/8", "NaN", "1e-1", "<script>", "130%", "1.3"]) assert.equal(probabilityMatches(answer, 1, 3), false, answer);
  const task = { ...bag, type: "compound" as const, event: [0, 1] };
  assert.equal(gradeProbabilityTask(task, { favourable: "6", value: "3/50" }).points, 1);
  assert.equal(gradeProbabilityTask(task, { favourable: "6", value: "1/2" }).points, .5);
  assert.equal(gradeProbabilityTask(task, {}).isAnswered, false);
  assert.equal(gradeProbabilityTask(task, { working: "I counted the balls" }).isAnswered, true);
});
test("all four types and three levels round-trip in all supported languages", () => {
  for (const taskType of PROBABILITY_MODES) for (const level of PROBABILITY_LEVELS) for (const language of ["nb", "en", "pt"]) {
    const sheet = generateProbabilityWorksheet({ ...DEFAULT_PROBABILITY_SETTINGS, taskType, level, taskCount: 24 }, language, true, seeded(493));
    assert.deepEqual(sanitizeProbabilityWorksheet(JSON.parse(JSON.stringify(sheet))), sheet, `${taskType}/${level}/${language}`);
    const answers = Object.fromEntries(sheet.tasks.map(task => [task.id, probabilityExpected(task)]));
    assert.equal(gradeProbabilityWorksheet(sheet, answers).percentAuto, 100);
    assert.equal(gradeProbabilityWorksheet(sheet, {}).unansweredAuto, 24);
    for (const task of sheet.tasks) { const p = probabilityOutcomes(task); assert.ok(p.favourable >= 0 && p.favourable <= p.total); assert.ok(!/[{}]|undefined/.test(probabilityTaskPrompt(task, language))); }
    if (taskType === "mixed") assert.equal(new Set(sheet.tasks.map(t => t.type)).size, 4);
  }
});
test("invalid settings and forged task data are rejected; stored answers are not trusted", () => {
  for (const patch of [{ taskCount: 0 }, { taskCount: 61 }, { taskCount: 1.5 }, { level: "bad" }, { taskType: "bad" }, { showSupport: 1 }]) assert.throws(() => normalizeProbabilitySettings({ ...DEFAULT_PROBABILITY_SETTINGS, ...patch }));
  const sheet = generateProbabilityWorksheet(DEFAULT_PROBABILITY_SETTINGS, "nb", false, seeded(7));
  for (const patch of [{ id: "bad/id" }, { event: [-1] }, { event: [0, 0] }, { sum: 7 }, { replacement: false }, { level: "hard" }, { experiment: { kind: "die", counts: [9] } }, { experiment: { kind: "bag", counts: [24, 24, 24] } }]) {
    const invalid = structuredClone(sheet); Object.assign(invalid.tasks[0], patch); assert.equal(sanitizeProbabilityWorksheet(invalid), null);
  }
  const duplicate = structuredClone(sheet); duplicate.tasks[1].id = duplicate.tasks[0].id; assert.equal(sanitizeProbabilityWorksheet(duplicate), null);
  const cleaned = sanitizeProbabilityWorksheet({ ...sheet, tasks: sheet.tasks.map(t => ({ ...t, expected: "forged" })) })!;
  assert.ok(cleaned); assert.equal("expected" in cleaned.tasks[0], false);
});
test("paper pages preserve order with no empty trailing page", () => {
  assert.deepEqual(probabilityFullPageCounts(true).slice(0, 3), [6, 12, 18]);
  assert.deepEqual(probabilityFullPageCounts(false).slice(0, 3), [8, 18, 28]);
  for (const support of [true, false]) for (let n = 1; n <= 60; n++) { const tasks = Array.from({ length: n }, (_, i) => i); const pages = probabilityPrintPages(tasks, support); assert.deepEqual(pages.flatMap(p => p.tasks), tasks); assert.ok(pages.every(p => p.tasks.length)); }
});
test("Space identifies a stored probability worksheet and reopens its editor", () => {
  const sheet = generateProbabilityWorksheet(DEFAULT_PROBABILITY_SETTINGS);
  const state = getAssignmentDerivedState({ mathWorksheet: sheet, mathType: "probability" } as Parameters<typeof getAssignmentDerivedState>[0], null);
  assert.equal(state.isProbabilityAssignment, true);
  assert.equal(state.isGeometryAssignment, false);
  assert.deepEqual(state.probabilityWorksheet, sheet);
  assert.equal(mathEditorHref("nb", "saved/id?", "probability"), "/nb/producer/math/probability?edit=saved%2Fid%3F");
});
test("paper hides answers; digital marking is field-specific and teacher view agrees", () => {
  const sheet = generateProbabilityWorksheet({ ...DEFAULT_PROBABILITY_SETTINGS, taskType: "compound", level: "hard", taskCount: 12 }, "nb", true, seeded(5));
  const answers = { [sheet.tasks[0].id]: probabilityExpected(sheet.tasks[0]), [sheet.tasks[1].id]: { favourable: probabilityExpected(sheet.tasks[1]).favourable, value: "999" } };
  const paper = load(renderToStaticMarkup(<View worksheet={{ ...sheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck printMode />));
  assert.equal(paper(".length-page").length, 2); assert.equal(paper(".length-key,input,select,textarea,[data-answer-status]").length, 0);
  const withKey = load(renderToStaticMarkup(<View worksheet={sheet} printMode />)); assert.equal(withKey(".length-key").length, 1);
  const before = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} />)); assert.equal(before("[data-answer-status]").length, 0);
  const pupil = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} showAutoCheck readOnly />));
  const teacher = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} showAutoCheck readOnly showSummary={false} />));
  assert.equal(pupil('[data-answer-status="correct"]').length, 1); assert.equal(pupil('[data-answer-status="partial"]').length, 1); assert.equal(pupil('[data-answer-status="unanswered"]').length, 10);
  assert.equal(pupil('[aria-invalid="true"]').length, 2); assert.equal(pupil(".length-key").length, 0);
  assert.deepEqual(pupil("[data-answer-status]").map((_, e) => pupil(e).text()).get(), teacher("[data-answer-status]").map((_, e) => teacher(e).text()).get());
  assert.ok(pupil("input,select,textarea").toArray().every(e => pupil(e).attr("aria-label")));
});

test("fraction drafts, old answers and selected formats survive reading without changing grades", () => {
  for (const value of ["", "3/", "/10", "6/20", "0,3", "30%", "0", "1", "1/0", "wrong"]) for (const format of PROBABILITY_ANSWER_FORMATS) {
    const draft = { value, favourable: "", working: "synthetic explanation", format };
    const reopened = readProbabilityAnswer(JSON.parse(JSON.stringify(draft)));
    assert.deepEqual(reopened, draft);
    assert.equal(gradeProbabilityTask(bag, reopened).points, gradeProbabilityTask(bag, { value }).points);
    const snapshot = JSON.stringify(reopened);
    probabilityAnswerParts(reopened.value, format);
    assert.equal(JSON.stringify(reopened), snapshot, "Changing presentation cannot change the stored answer");
  }
  assert.equal(readProbabilityAnswer({ value: "3/10", format: "forged" }).format, undefined);
  assert.equal(probabilityAnswerFormat(""), "fraction");
  assert.equal(probabilityAnswerFormat("0,3"), "decimal");
  assert.equal(probabilityAnswerFormat("30%"), "percent");
  assert.deepEqual(probabilityAnswerParts("3/", "fraction"), { numerator: "3", denominator: "", scalar: "3/" });
  assert.deepEqual(probabilityAnswerParts("/10", "fraction"), { numerator: "", denominator: "10", scalar: "/10" });
  assert.equal(probabilityAnswerParts("1/3", "decimal").scalar, "0.333333");
  assert.equal(probabilityAnswerParts("1/3", "percent").scalar, "33.333333");
  assert.equal(probabilityAnswerParts("0,30", "decimal").scalar, "0,30", "Keep typed precision and decimal comma");
  assert.equal(probabilityAnswerParts("30,00%", "percent").scalar, "30,00");
});

test("default fractions have labelled touch inputs; old decimal/percent answers and paper remain usable", () => {
  for (const language of ["nb", "en", "pt"]) {
    const sheet = generateProbabilityWorksheet(DEFAULT_PROBABILITY_SETTINGS, language, false, seeded(8));
    const blank = load(renderToStaticMarkup(<View worksheet={sheet} />));
    assert.equal(blank('.probability-format button[aria-pressed="true"]').length, 6);
    assert.equal(blank('.probability-fraction-input input[inputmode="numeric"]').length, 12);
    assert.ok(blank(".probability-fraction-input input").toArray().every(e => blank(e).attr("aria-label")));
    const answers = { [sheet.tasks[0].id]: { value: "0,30" }, [sheet.tasks[1].id]: { value: "30%" }, [sheet.tasks[2].id]: { value: "3/10", format: "percent" } };
    const old = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} readOnly />));
    assert.equal(old(".probability-format button").length, 0);
    assert.deepEqual(old(".probability-scalar input").map((_, e) => old(e).attr("value")).get(), ["0,30", "30", "30"]);
    assert.ok(old("input,textarea").toArray().every(e => old(e).attr("readonly") !== undefined));
    const paper = load(renderToStaticMarkup(<View worksheet={sheet} printMode />));
    assert.equal(paper(".probability-print-fraction").length, 6);
    assert.equal(paper("input,button,.length-key").length, 0);
    const key = load(renderToStaticMarkup(<View worksheet={{ ...sheet, showAnswerKey: true }} printMode />));
    assert.equal(key(".probability-key .probability-fraction").length >= 6, true);
    const choice = load(renderToStaticMarkup(<View worksheet={{ ...sheet, tasks: sheet.tasks.map(t => ({ ...t, type: "classify" })) }} />));
    assert.equal(choice("select").length, 6); assert.equal(choice(".probability-answer-input").length, 0);
  }
});
