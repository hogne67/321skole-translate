import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { gradePowersTask, gradePowersWorksheet, powersTaskAnswer, type PowersTask, type PowersWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/powers/PowersWorksheetView").default as typeof import("@/components/generators/math/powers/PowersWorksheetView").default;
const tasks: PowersTask[] = [
  ...["correct", "exponent", "base"].map((id): PowersTask => ({ id, type: "write_power", base: 2, exponent: 3, operation: null, otherExponent: null })),
  { id: "multiply", type: "power_rules", base: 3, exponent: 2, operation: "multiply", otherExponent: 3 },
  { id: "divide", type: "power_rules", base: 5, exponent: 4, operation: "divide", otherExponent: 4 },
  ...["product", "extra"].map((id): PowersTask => ({ id, type: "expand", base: 2, exponent: 3, operation: null, otherExponent: null })),
  { id: "evaluate", type: "evaluate", base: 12, exponent: 6, operation: null, otherExponent: null },
  { id: "zero", type: "evaluate", base: 7, exponent: 0, operation: null, otherExponent: null },
  { id: "blank", type: "write_power", base: 2, exponent: 3, operation: null, otherExponent: null },
];
const answers = { correct: { base: "2", exponent: "3" }, exponent: { base: "2", exponent: "4" }, base: { base: "8", exponent: "3" },
  multiply: { base: "3", exponent: "" }, divide: { base: "5", exponent: "0" }, product: { value: "2*3*2" }, extra: { value: "2 × 2 × 2 × 2" }, evaluate: { value: "2\u202f985\u202f984" }, zero: { value: "0" } };
const settings = { taskType: "mixed" as const, maxBase: 12, maxExponent: 6, taskCount: tasks.length, includeZeroExponent: true, ruleOperation: "mixed" as const, showSupport: false };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: PowersWorksheet = { version: 1, kind: "powers", language, title: "Powers", instructions: "Solve", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`powers feedback separates base and exponent, including zero (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradePowersWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 5, 1, 1, 59]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".powers-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), ["correct", "partial", "partial", "partial", "correct", "partial", "partial", "correct", "wrong", "unanswered"]);
      assert.equal($("input:not([readonly]), .length-key").length, 0);
      assert.deepEqual(items.eq(1).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.equal(items.eq(1).find("input[aria-invalid='true']").length, 1);
      assert.deepEqual(items.eq(1).find("input").toArray().map(el => $(el).attr("value")), ["2", "4"]);
      assert.deepEqual(items.eq(2).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.ok(items.eq(1).find(".length-result").text().includes("50%"));
      assert.ok(items.eq(1).find(".length-result").text().includes(powersTaskAnswer(tasks[1])));
      assert.equal(items.eq(4).find(".powers-exponent-field input").attr("value"), "0");
      assert.equal(items.eq(4).find(".powers-exponent-field").attr("data-field-status"), "correct");
      assert.ok(items.eq(5).find(".length-result").text().includes("67%"));
      assert.ok(items.eq(6).find(".length-result").text().includes("75%"));
      assert.equal(items.eq(7).find("input").attr("value"), answers.evaluate.value);
      assert.equal(items.eq(8).find("input").attr("value"), "0");
      assert.equal(items.eq(8).find("input").attr("data-field-status"), "wrong");
      assert.equal(items.eq(9).find('[data-field-status="unanswered"]').length, 2);
      $("input, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "5", "1", "1", "59%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`powers draft and paper hide corrections and preserve blank exponent spaces (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".powers-task").length, tasks.length);
      if (printMode) {
        assert.equal($("input, button, .powers-original-answer").length, 0);
        assert.equal($(".powers-base-blank, .powers-exponent-blank").length, 12);
      }
    }
  });
}

test("saved power strings and value-only answers display the same fields as the canonical grader", () => {
  const worksheet: PowersWorksheet = { version: 1, kind: "powers", language: "nb", title: "Powers", instructions: "Solve", settings: { ...settings, taskType: "write_power", taskCount: 1 }, tasks: [tasks[0]], showAnswerKey: false };
  for (const answer of ["2³", "2^3", { value: "2³" }, { base: "", exponent: "", value: "2 ^ 3" }, { base: "0002", exponent: "003" }]) {
    const before = structuredClone(answer);
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ correct: answer }} readOnly showAutoCheck />));
    assert.equal(gradePowersTask(tasks[0], answer).isCorrect, true);
    assert.equal($(".powers-task").attr("data-answer-status"), "correct");
    assert.equal($('[data-field-status="correct"]').length, 2);
    assert.ok($("input").toArray().every(el => ($(el).attr("value") ?? "").trim() !== ""));
    assert.equal($(".powers-original-answer").length, 0);
    assert.deepEqual(answer, before);
  }
});
test("a numerical value alone stays wrong for a power task and remains visible for review", () => {
  const worksheet: PowersWorksheet = { version: 1, kind: "powers", language: "en", title: "Powers", instructions: "Solve", settings: { ...settings, taskType: "write_power", taskCount: 1 }, tasks: [tasks[0]], showAnswerKey: false };
  for (const answer of ["8", { value: "8" }]) {
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ correct: answer }} readOnly showAutoCheck />));
    assert.equal($(".powers-task").attr("data-answer-status"), "wrong");
    assert.ok($(".powers-original-answer").text().includes("8"));
    assert.ok($(".length-result").text().includes("2³"));
  }
});
test("multiple powers views keep feedback descriptions unique", () => {
  const worksheet: PowersWorksheet = { version: 1, kind: "powers", language: "nb", title: "Powers", instructions: "Solve", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
