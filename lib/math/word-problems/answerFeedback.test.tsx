import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { getWordProblemsCopy, gradeWordProblemsWorksheet, wordProblemsExpected, wordProblemsUnit, wordProblemsUnitLabel, wordProblemsUnitOptions, type WordProblemsAnswer, type WordProblemsTask, type WordProblemsWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/word-problems/WordProblemsWorksheetView").default as typeof import("@/components/generators/math/word-problems/WordProblemsWorksheetView").default;
const examples: { type: WordProblemsTask["type"]; values: number[] }[] = [
  { type: "add", values: [1, 2] }, { type: "subtract", values: [3, 3] }, { type: "multiply", values: [3, 4] }, { type: "divide", values: [12, 3] },
  { type: "add_add", values: [2, 3, 4] }, { type: "subtract_subtract", values: [9, 3, 2] }, { type: "multiply_multiply", values: [2, 3, 2] }, { type: "divide_divide", values: [24, 3, 2] },
  { type: "multiply_subtract", values: [3, 4, 2] }, { type: "add_divide", values: [3, 5, 2] }, { type: "subtract_multiply", values: [7, 3, 2] }, { type: "divide_add", values: [12, 3, 2] },
];
const contexts = ["apples", "money", "metres", "rice", "juice", "books"] as const;
const tasks: WordProblemsTask[] = examples.map((example, i) => ({ ...example, id: "problem" + i, context: contexts[i % contexts.length], name: "Mina" }));
const working = "Min egen metode: <mellomsteg> og forklaring";
const answers: Record<string, WordProblemsAnswer> = {};
tasks.forEach((task, i) => {
  if (i % 6 === 5) return;
  answers[task.id] = { value: String(wordProblemsExpected(task)), unit: wordProblemsUnit(task), working };
  if (i % 6 === 1) answers[task.id].unit = wordProblemsUnitOptions(task).find(unit => unit !== wordProblemsUnit(task))!;
  if (i % 6 === 2) answers[task.id].unit = "";
  if (i % 6 === 3) answers[task.id].value = String(wordProblemsExpected(task) + 1);
  if (i % 6 === 4) { answers[task.id].value = ""; answers[task.id].unit = ""; }
});
answers.problem1.value = "−0,00";

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: WordProblemsWorksheet = { version: 1, kind: "word_problems", language, title: "Word problems", instructions: "Solve",
    settings: { operation: "mixed", steps: "mixed", theme: "mixed", maximum: 100, taskCount: 12, showSupport }, tasks, showAnswerKey: true };
  test(`word problem feedback separates number and unit without judging working (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradeWordProblemsWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [2, 4, 4, 2, 43]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".word-problems-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), Array.from({ length: 12 }, (_, i) => ["correct", "partial", "partial", "wrong", "wrong", "unanswered"][i % 6]));
      assert.equal($("input:not([readonly]), textarea:not([readonly]), select:not([disabled]), .length-key").length, 0);
      assert.equal(items.eq(1).find("input").attr("value"), "−0,00");
      assert.deepEqual(items.eq(1).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.equal(items.eq(1).find('input[aria-invalid="true"]').length, 0);
      assert.equal(items.eq(1).find('select[aria-invalid="true"]').length, 1);
      assert.equal(items.eq(1).find("select option[selected]").attr("value"), answers.problem1.unit);
      assert.ok(items.eq(1).find(".length-result").text().includes("80%"));
      assert.ok(items.eq(1).find(".length-result").text().includes(getWordProblemsCopy(language).partial));
      assert.ok(items.eq(1).find('[data-field-status="wrong"]').text().includes(wordProblemsUnitLabel(wordProblemsUnit(tasks[1]), language)));
      assert.deepEqual(items.eq(2).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
      assert.deepEqual(items.eq(4).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["unanswered", "unanswered"]);
      assert.equal(items.eq(4).find("textarea").text(), working);
      assert.equal($("textarea[aria-invalid], .word-problems-working [data-field-status]").length, 0);
      assert.ok($(".word-problems-note").text().includes(getWordProblemsCopy(language).checkNote));
      $("input, select, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["2", "4", "4", "2", "43%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`word problem draft and paper hide correction and preserve working space (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".word-problems-task").length, 12);
      if (printMode) {
        assert.equal($("input, textarea, select, button").length, 0);
        assert.equal($(".word-problems-lines").length, 12);
        assert.equal($(".word-problems-task").text().includes(working), false);
      } else assert.equal($("textarea").eq(4).text(), working);
    }
  });
}

test("multiple word problem views keep feedback descriptions unique", () => {
  const worksheet: WordProblemsWorksheet = { version: 1, kind: "word_problems", language: "nb", title: "Word problems", instructions: "Solve",
    settings: { operation: "add", steps: 1, theme: "objects", maximum: 100, taskCount: 1, showSupport: false }, tasks: [tasks[0]], showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
