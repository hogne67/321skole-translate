import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { gradePercentageTask, gradePercentageWorksheet, PERCENTAGE_TASK_TYPES, type PercentageAnswer, type PercentageTask, type PercentageWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/percentage/PercentageWorksheetView").default as typeof import("@/components/generators/math/percentage/PercentageWorksheetView").default;
const tasks: PercentageTask[] = PERCENTAGE_TASK_TYPES.flatMap(type => Array.from({ length: 4 }, (_, i) => ({ id: type + "_" + i, type, part: 50, whole: 200, percent: 25 })));
const answers: Record<string, unknown> = Object.fromEntries(tasks.map((task, i) => {
  const correct = gradePercentageTask(task, null).correctAnswer;
  const field = task.type === "find_percentage" ? "percent" : task.type === "discount" || task.type === "increase" ? "finalValue" : "result";
  return [task.id, i % 4 === 0 ? correct : i % 4 === 1 ? { ...correct, [field]: "0", conclusion: "Syntetisk forklaring" } : i % 4 === 2 ? { numerator: "0", multiplier: "0", denominator: "0", percent: "0", result: "0", change: "0", finalValue: "0" } : {}];
}));

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: PercentageWorksheet = { version: 1, kind: "percentage", language, title: "Percentages", instructions: "Calculate", showAnswerKey: true,
    settings: { minimum: 1, maximum: 1000, taskCount: tasks.length, showSupport, showConclusion: true, taskType: "mixed" }, tasks };
  for (const role of ["student", "teacher"]) {
    test(`percentage field feedback preserves half and quarter credit for ${role}, support=${showSupport} (${language})`, () => {
      const before = structuredClone({ worksheet, answers });
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".percentage-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), tasks.map((_, i) => ["correct", "partial", "wrong", "unanswered"][i % 4]));
      assert.equal($("input[readonly]").length, 96);
      assert.equal($(".percentage-feedback").length, 20);
      assert.equal($(".percentage-support").length > 0, showSupport);
      assert.equal($(".length-key").length, 0);
      for (let i = 0; i < tasks.length; i++) {
        const item = items.eq(i), fields = item.find("input");
        if (i % 4 === 0) assert.equal(item.find('[data-field-status="correct"]').length, fields.length);
        if (i % 4 === 1) {
          assert.equal(item.find('[aria-invalid="true"]').length, 1);
          assert.equal(item.find('[data-field-status="correct"]').length, fields.length - 1);
          assert.ok(item.find(".percentage-status-label").text().includes(i < 12 ? "50%" : "75%"));
          assert.equal(fields.last().val(), "0");
        }
        if (i % 4 === 3) assert.equal(item.find('[data-field-status="unanswered"]').length, fields.length);
      }
      $("input").each((_, el) => assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1));
      assert.equal($("textarea[data-field-status], textarea[aria-invalid]").length, 0);
      const grade = gradePercentageWorksheet(worksheet, answers);
      assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [5, 5, 5, 5, 40]);
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["5", "5", "5", "5", "40%"]);
      }
      assert.deepEqual({ worksheet, answers }, before);
    });
  }
  test(`percentage drafts and paper conceal corrections, support=${showSupport} (${language})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-summary, .percentage-feedback, .length-key").length, 0);
      assert.equal($(".percentage-task").length, 20);
      if (printMode) assert.equal($(".percentage-blank").length, 96);
    }
  });
}

test("equivalent fraction setups receive green fields instead of literal-answer mismatches", () => {
  const task: PercentageTask = { id: "equivalent", type: "discount", part: 50, whole: 200, percent: 25 };
  const answer: PercentageAnswer = { numerator: "1", multiplier: "200", denominator: "4", percent: "", result: "50,0", change: "50", finalValue: "150" };
  const worksheet: PercentageWorksheet = { version: 1, kind: "percentage", title: "Discount", language: "nb", instructions: "Calculate", showAnswerKey: false, settings: { minimum: 1, maximum: 1000, taskCount: 1, showSupport: true }, tasks: [task] };
  const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ equivalent: answer }} showAutoCheck />));
  assert.equal($(".percentage-task").attr("data-answer-status"), "correct");
  assert.equal($('[data-field-status="correct"]').length, 6);
  assert.equal($("[aria-invalid]").length, 0);
  assert.equal(gradePercentageTask(task, answer).directSetup, false);
});
