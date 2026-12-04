import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { equationSteps, gradeEquationTask, gradeEquationWorksheet, getEquationCopy, type EquationAnswer, type EquationTask, type EquationWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/equations/EquationWorksheetView").default as typeof import("@/components/generators/math/equations/EquationWorksheetView").default;
const fixtures: EquationTask[] = [
  { id: "add", type: "add", coefficient: 1, constant: 3, right: 8 },
  { id: "subtract", type: "subtract", coefficient: 1, constant: -3, right: 2 },
  { id: "multiply", type: "multiply", coefficient: 3, constant: 0, right: 15 },
  { id: "divide", type: "divide", coefficient: 3, constant: 0, right: 5 },
  { id: "multiply_add", type: "multiply_add", coefficient: 3, constant: 3, right: 18 },
  { id: "multiply_subtract", type: "multiply_subtract", coefficient: 3, constant: -3, right: 12 },
  { id: "both_sides", type: "both_sides", coefficient: 5, constant: 4, rightCoefficient: 2, right: 10 },
  { id: "parentheses", type: "parentheses", coefficient: 3, constant: 2, right: 18 },
  { id: "fraction", type: "fraction", coefficient: 2, constant: 2, right: 4, denominator: 3 },
];
const tasks = fixtures.flatMap(task => Array.from({ length: 4 }, (_, i) => ({ ...task, id: task.id + "_" + i })));
const answers = Object.fromEntries(tasks.map((task, index) => {
  const correct = gradeEquationTask(task, null).correctAnswer;
  const partial = structuredClone(correct);
  partial.steps[partial.steps.length - 1].right = "999";
  return [task.id, index % 4 === 0 ? correct : index % 4 === 1 ? partial : index % 4 === 2 ? { steps: equationSteps(task).map(() => ({ operation: "+", operand: "999", right: "999", operandType: "number", coefficient: "999", constant: "999" })) } : {}];
}));
function sheet(language: EquationWorksheet["language"], showSupport: boolean, selectedTasks = tasks): EquationWorksheet {
  return { version: 1, kind: "equations", language, title: "Equations", instructions: "Solve", showAnswerKey: true,
    settings: { minimum: -100, maximum: 100, taskCount: selectedTasks.length, taskType: "mixed", showSupport, allowDecimals: true, allowNegative: true }, tasks: selectedTasks };
}

for (const language of ["nb", "en", "pt"] as const) for (const support of [false, true]) {
  for (const role of ["student", "teacher"]) {
    test(`equation feedback preserves step grading for ${role}, support=${support} (${language})`, () => {
      const worksheet = sheet(language, support), before = structuredClone({ worksheet, answers });
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".equation-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), tasks.map((_, i) => ["correct", "partial", "wrong", "unanswered"][i % 4]));
      for (let i = 0; i < tasks.length; i++) {
        const item = items.eq(i);
        if (i % 4 === 0) assert.equal(item.find("[aria-invalid]").length, 0);
        if (i % 4 === 1) {
          assert.equal(item.find('[aria-invalid="true"]').length, 1);
          assert.equal(item.find("input").last().val(), "999");
          assert.equal(item.find(".equation-step").last().attr("data-step-status"), "partial");
        }
        if (i % 4 === 3) assert.equal(item.find('[data-step-status="unanswered"]').length, equationSteps(tasks[i]).length);
      }
      $("input, select").each((_, el) => assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1));
      assert.equal($("select:not([disabled]), input:not([readonly]), .length-key").length, 0);
      const grade = gradeEquationWorksheet(worksheet, answers);
      assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto], [9, 9, 9, 9]);
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["9", "9", "9", "9", grade.percentAuto + "%"]);
      }
      assert.deepEqual({ worksheet, answers }, before);
    });
  }
  test(`equation draft and paper hide grading, support=${support} (${language})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...sheet(language, support), showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-step-status], [data-field-status], [aria-invalid], .equation-feedback, .length-summary, .length-key").length, 0);
      assert.equal($(".equation-task").length, tasks.length);
    }
  });
}

test("follow-through calculations retain green fields without hiding the original error", () => {
  const task = fixtures[6], correct = gradeEquationTask(task, null).correctAnswer;
  const answer: EquationAnswer = structuredClone(correct);
  answer.steps[0].right = "13";
  answer.steps[1].right = "9";
  answer.steps[2].right = "3";
  const result = gradeEquationTask(task, answer);
  assert.equal(result.steps[0].answerCorrect, false);
  assert.equal(result.steps[1].followThroughCorrect, true);
  assert.equal(result.steps[2].followThroughCorrect, true);
  const $ = load(renderToStaticMarkup(<View worksheet={sheet("nb", true, [task])} answersByTaskId={{ [task.id]: answer }} showAutoCheck />));
  assert.equal($(".equation-task").attr("data-answer-status"), "partial");
  assert.equal($(".equation-step").eq(0).find('[aria-invalid="true"]').length, 1);
  assert.equal($(".equation-step").eq(1).find('[aria-invalid="true"]').length, 0);
  assert.equal($(".equation-step").eq(2).find('[aria-invalid="true"]').length, 0);
  assert.ok($(".equation-feedback").text().includes(getEquationCopy("nb").followThrough));
});

test("equivalent inverse operations and reciprocal division do not get false error markers", () => {
  for (const [task, answer] of [
    [fixtures[0], { steps: [{ operation: "+", operand: "-3", right: "5" }] }],
    [{ ...fixtures[2], coefficient: 2, right: 10 }, { steps: [{ operation: "*", operand: "0,5", right: "5" }] }],
  ] as const) {
    assert.equal(gradeEquationTask(task, answer).isCorrect, true);
    const $ = load(renderToStaticMarkup(<View worksheet={sheet("nb", false, [task])} answersByTaskId={{ [task.id]: answer }} showAutoCheck />));
    assert.equal($(".equation-task").attr("data-answer-status"), "correct");
    assert.equal($("[aria-invalid]").length, 0);
  }
});
