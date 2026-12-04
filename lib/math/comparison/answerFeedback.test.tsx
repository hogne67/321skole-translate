import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { compareValues, getComparisonCopy, gradeComparisonWorksheet, type ComparisonTask, type ComparisonWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/comparison/ComparisonWorksheetView").default as typeof import("@/components/generators/math/comparison/ComparisonWorksheetView").default;
const pairs: [ComparisonTask["left"], ComparisonTask["right"]][] = [
  [{ form: "fraction", numerator: 1, denominator: 4 }, { form: "decimal", numerator: 50, denominator: 100 }],
  [{ form: "percent", numerator: 75, denominator: 100 }, { form: "fraction", numerator: 1, denominator: 2 }],
  [{ form: "fraction", numerator: 1, denominator: 2 }, { form: "percent", numerator: 50, denominator: 100 }],
  [{ form: "decimal", numerator: 50, denominator: 100 }, { form: "percent", numerator: 50, denominator: 100 }],
  [{ form: "fraction", numerator: 3, denominator: 4 }, { form: "percent", numerator: 25, denominator: 100 }],
  [{ form: "decimal", numerator: 0, denominator: 100 }, { form: "fraction", numerator: 1, denominator: 4 }],
];
const tasks: ComparisonTask[] = pairs.map(([left, right], i) => ({ id: String(i + 1), type: "comparison", left, right, answer: compareValues(left, right) }));
const answers = { "1": "<", "2": "<", "4": "=", "5": "=" };

for (const language of ["nb", "en", "pt"] as const) for (const visualSupport of [false, true]) {
  const worksheet: ComparisonWorksheet = {
    version: 1, kind: "comparison", language, title: "Compare", instructions: "Compare the values", showAnswerKey: true,
    settings: { forms: ["fraction", "decimal", "percent"], mode: "mixed", denominators: [2, 4, 5, 10, 20], visualSupport, taskCount: tasks.length }, tasks,
  };
  const common = getMeasurementCopy(language), copy = getComparisonCopy(language);
  const expected = ["correct", "wrong", "unanswered", "correct", "wrong", "unanswered"];

  for (const role of ["student", "teacher"]) {
    test(`comparison feedback agrees for ${role}, support=${visualSupport} (${language})`, () => {
      const before = structuredClone({ worksheet, answers });
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $("[data-answer-status]");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), expected);
      assert.equal($(".comparison-readonly").length, 6);
      assert.equal(items.eq(1).find(".comparison-readonly").text(), "<");
      assert.ok(items.eq(1).find(".length-result").text().includes(">"));
      assert.ok(items.eq(1).find(".length-result").text().includes(copy.greater));
      assert.ok(items.eq(2).find(".length-result").text().includes(copy.equal));
      assert.ok(items.eq(5).find(".length-result").text().includes(copy.less));
      assert.ok(items.eq(2).text().includes(common.unanswered));
      assert.equal($(".comparison-visual").length, visualSupport ? 12 : 0);
      assert.equal($(".length-key, select").length, 0);
      $(".comparison-readonly").each((_, el) => {
        assert.ok($(el).attr("aria-label"));
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["2", "2", "2", "33%"]);
      }
      const grade = gradeComparisonWorksheet(worksheet, answers);
      assert.deepEqual([grade.correctAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [2, 2, 2, 33]);
      assert.deepEqual({ worksheet, answers }, before);
    });
  }

  test(`comparison drafts and paper conceal corrections, support=${visualSupport} (${language})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [aria-invalid], .length-summary, .length-result, .length-key").length, 0);
      assert.equal($(".comparison-visual").length, visualSupport ? 12 : 0);
      if (printMode) assert.equal($(".comparison-blank").length, 6);
      else assert.equal($("select").length, 6);
    }
  });
}
