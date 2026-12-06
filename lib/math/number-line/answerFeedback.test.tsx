import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { formatNumberLineValue, gradeNumberLineWorksheet, numberLineValue, NUMBER_LINE_FORMS, NUMBER_LINE_TYPES, type NumberLineForm, type NumberLineTask, type NumberLineWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/number-line/NumberLineWorksheetView").default as typeof import("@/components/generators/math/number-line/NumberLineWorksheetView").default;
function sheet(language: NumberLineWorksheet["language"], form: NumberLineForm, showSupport: boolean): NumberLineWorksheet {
  const step = form === "integers" ? "1" : form === "decimals" ? "0.1" : "1/4";
  const tasks: NumberLineTask[] = NUMBER_LINE_TYPES.flatMap(type => Array.from({ length: 3 }, (_, i) => ({ id: type + "_" + i, type, start: "0", step, intervals: 10, targetIndex: 5 })));
  return { version: 1, kind: "number_line", title: "Number lines", instructions: "Solve", language, showAnswerKey: true,
    settings: { taskType: "mixed", form, showSupport, step, intervals: 10, minimum: 0, maximum: 20, taskCount: tasks.length }, tasks };
}
function answersFor(worksheet: NumberLineWorksheet) {
  return Object.fromEntries(worksheet.tasks.map((task, i) => [task.id, i % 3 === 0 ? worksheet.settings.form === "integers" ? "5.0" : worksheet.settings.form === "decimals" ? "1/2" : "1,25" : i % 3 === 1 ? numberLineValue(task, 3).toFraction() : ""]));
}

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  for (const role of ["student", "teacher"]) {
    test(`number-line feedback and placement correction agree for ${role}, support=${showSupport} (${language})`, () => {
      for (const form of NUMBER_LINE_FORMS) {
        const worksheet = sheet(language, form, showSupport), answers = answersFor(worksheet), before = structuredClone({ worksheet, answers });
        const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
        const items = $(".number-line-task");
        assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), worksheet.tasks.map((_, i) => ["correct", "wrong", "unanswered"][i % 3]));
        assert.equal($("input[readonly]").length, form === "fractions" ? 15 : 9);
        assert.equal($("[aria-invalid]").length, form === "fractions" ? 6 : 3);
        assert.equal($(".number-line-mark-button, .length-key").length, 0);
        assert.equal($(".number-line-selection").length, 2);
        assert.equal($(".number-line-correction").length, 2);
        assert.equal(items.eq(6).find(".number-line-correction").length, 0);
        const wrongPlace = items.eq(7);
        assert.ok(Math.abs(Number(wrongPlace.find(".number-line-selection").attr("cx")) - 204.8) < 0.000001);
        assert.equal(wrongPlace.find(".number-line-correction circle").attr("cx"), "320");
        assert.ok(wrongPlace.find("desc").text().includes(getMeasurementCopy(language).correctAnswer));
        const expected = formatNumberLineValue(numberLineValue(worksheet.tasks[7]), form, language);
        if (form === "fractions") {
          const fraction = wrongPlace.find(".length-result .number-line-fraction");
          assert.equal(fraction.children().first().text() + "/" + fraction.children().last().text(), expected);
        } else assert.ok(wrongPlace.find(".length-result").text().includes(expected));
        $("input").each((_, el) => {
          assert.equal($("label").filter((_, label) => $(label).attr("for") === $(el).attr("id")).length, 1);
          assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1);
        });
        const grade = gradeNumberLineWorksheet(worksheet, answers);
        assert.deepEqual([grade.correctAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 3, 3, 33]);
        assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
        if (role === "student") {
          assert.equal($(".length-summary").attr("tabindex"), "-1");
          assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
          assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "3", "3", "33%"]);
        }
        assert.deepEqual({ worksheet, answers }, before);
      }
    });
  }
  test(`number-line drafts and paper hide correction targets, support=${showSupport} (${language})`, () => {
    for (const form of NUMBER_LINE_FORMS) for (const printMode of [false, true]) {
      const worksheet = { ...sheet(language, form, showSupport), showAnswerKey: false };
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answersFor(worksheet)} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [aria-invalid], .length-summary, .length-result, .length-key, .number-line-correction").length, 0);
      assert.equal($(".number-line-task").length, 9);
      assert.equal($("input").length, printMode ? 0 : form === "fractions" ? 15 : 9);
      assert.equal($(".number-line-mark-button").length, printMode ? 0 : 33);
    }
  });
}

test("multiple number-line views keep unique input and SVG labels", () => {
  const worksheet = sheet("nb", "integers", false);
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} /><View worksheet={worksheet} /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
