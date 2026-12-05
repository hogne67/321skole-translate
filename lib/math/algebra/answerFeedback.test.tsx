import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_ALGEBRA_SETTINGS, algebraTaskAnswer, getAlgebraCopy, gradeAlgebraTask, gradeAlgebraWorksheet, type AlgebraTask, type AlgebraWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/algebra/AlgebraWorksheetView").default as typeof import("@/components/generators/math/algebra/AlgebraWorksheetView").default;
const tasks: AlgebraTask[] = [
  ...["correct", "unfinished", "coefficient"].map(id => ({ id, type: "mixed" as const, expression: "2a + a + b · b + 4" })),
  ...["wrong", "invalid", "blank", "parentheses"].map(id => ({ id, type: "mixed" as const, expression: "2(a + b) + a + b" })),
  { id: "negative", type: "mixed", expression: "−2(a + b) + a + b" },
  { id: "squares", type: "mixed", expression: "a · a + b · b + a · a" },
  { id: "zero", type: "mixed", expression: "2a − 2a + b · b − b²" },
];
const answers = {
  correct: { value: "b^2 + 4 + 3*a" }, unfinished: { value: tasks[0].expression }, coefficient: { value: "3a + b² + 5" },
  wrong: { value: "3ab" }, invalid: { value: "a+b=ab" }, parentheses: { value: "2(a+b)+a+b" },
  negative: { value: "−b−a" }, squares: { value: "b^2+2a²" }, zero: "0",
};
const statuses = ["correct", "partial", "partial", "wrong", "wrong", "unanswered", "partial", "correct", "correct", "correct"];
const settings = { ...DEFAULT_ALGEBRA_SETTINGS, level: "mixed" as const, allowNegative: true, taskCount: tasks.length };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: AlgebraWorksheet = { version: 1, kind: "algebra", language, title: "Algebra", instructions: "Simplify", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`algebra feedback preserves exact grading and unfinished reasons (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const common = getMeasurementCopy(language), copy = getAlgebraCopy(language);
    const grade = gradeAlgebraWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [4, 3, 2, 1, 53]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".algebra-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), button, .length-key").length, 0);
      assert.equal(items.eq(0).find("input").attr("value"), answers.correct.value);
      assert.equal(items.eq(0).find("input").attr("aria-invalid"), undefined);
      assert.ok(items.eq(1).find(".length-result").text().includes("50%"));
      assert.ok(items.eq(1).find(".length-result").text().includes(copy.unfinished));
      assert.ok(items.eq(2).find(".length-result").text().includes("33%"));
      assert.ok(items.eq(4).find(".length-result").text().includes(copy.invalidAnswer));
      assert.equal(items.eq(4).find("input").attr("value"), "a+b=ab");
      assert.equal(items.eq(5).find("input").attr("aria-invalid"), undefined);
      assert.ok(items.eq(6).find(".length-result").text().includes(copy.unfinished));
      assert.equal(items.eq(9).find("input").attr("value"), "0");
      items.each((index, el) => {
        const item = $(el), result = item.find(".length-result");
        assert.equal(item.find("input").attr("aria-invalid"), ["partial", "wrong"].includes(statuses[index]) ? "true" : undefined);
        assert.ok(item.attr("aria-label")?.includes(statuses[index] === "partial" ? copy.partial : statuses[index] === "correct" ? common.correct : statuses[index] === "wrong" ? common.wrong : common.unanswered));
        if (statuses[index] !== "correct") assert.ok(result.text().includes(algebraTaskAnswer(tasks[index])));
      });
      $("input, .algebra-task").each((_, el) => {
        for (const id of ($(el).attr("aria-describedby") ?? "").split(" ")) {
          assert.ok(id);
          assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
        }
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["4", "3", "2", "1", "53%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`algebra draft and paper hide feedback without changing symbol tools (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".algebra-task").length, tasks.length);
      if (printMode) {
        assert.equal($("input, button, output").length, 0);
        assert.equal($(".algebra-answer-space").length, tasks.length);
      } else {
        assert.equal($("button").length, tasks.length * 8);
        assert.equal($("input:not([readonly])").length, tasks.length);
        assert.equal($("input").first().attr("value"), answers.correct.value);
      }
    }
  });
}

test("sum/product confusion stays wrong; reordered and legacy string answers retain their grades", () => {
  for (const [expression, answer, expected] of [["a+b", "ab", 0], ["b*b", "2b", 0], ["a+b", "b+a", 1], ["2*a*3*b", "6ba", 1], ["a-a", "0", 1]] as const) {
    const task: AlgebraTask = { id: "only", type: "collect", expression };
    const worksheet: AlgebraWorksheet = { version: 1, kind: "algebra", language: "nb", title: "Algebra", instructions: "Simplify", settings: { ...settings, taskCount: 1 }, tasks: [task], showAnswerKey: false };
    assert.equal(gradeAlgebraTask(task, answer).points, expected);
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ only: answer }} readOnly showAutoCheck />));
    assert.equal($("input").attr("value"), answer);
    assert.equal($(".algebra-task").attr("data-answer-status"), expected ? "correct" : "wrong");
  }
});

test("multiple algebra views keep help and feedback descriptions unique", () => {
  const worksheet: AlgebraWorksheet = { version: 1, kind: "algebra", language: "nb", title: "Algebra", instructions: "Simplify", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
