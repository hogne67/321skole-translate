import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_SCALE_SETTINGS, getScaleCopy, gradeScaleTask, gradeScaleWorksheet, scaleAnswerText, type ScaleMeasurementTask, type ScaleSimilarTask, type ScaleTask, type ScaleWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/scale/ScaleWorksheetView").default as typeof import("@/components/generators/math/scale/ScaleWorksheetView").default;
const measure: ScaleMeasurementTask = { id: "base", type: "real_length", drawing: 5, real: 5, realUnit: "m", left: 1, right: 100, context: "plan" };
const similar: ScaleSimilarTask = { id: "similar", type: "similar_sides", shape: "triangle", a: 3, b: 3.5, factor: 2.5, missing: "small", unit: "m" };
const ratio: ScaleMeasurementTask = { ...measure, type: "find_scale" };
const tasks: ScaleTask[] = [
  { ...ratio, id: "ratio" }, { ...ratio, id: "unsimplified" }, { ...ratio, id: "decimalRatio" },
  { ...ratio, id: "wrongRatio" }, { ...ratio, id: "missingRatio" }, { ...ratio, id: "blank" },
  { ...ratio, id: "enlargement", left: 5, right: 1, drawing: 12.5, real: 2.5, realUnit: "cm", context: "model" },
  { ...ratio, id: "reversed", left: 5, right: 1, drawing: 12.5, real: 2.5, realUnit: "cm", context: "model" },
  { ...measure, id: "length" }, { ...measure, id: "drawing", type: "drawing_length" },
  { ...similar, id: "small" }, { ...similar, id: "large", shape: "rectangle", missing: "large" },
  { ...measure, id: "missingUnit" }, { ...measure, id: "workingOnly" }, { ...measure, id: "zero" },
  { ...measure, id: "map", drawing: 4, real: .4, realUnit: "km", right: 10000, context: "map" },
];
const answers = {
  ratio: { ratioLeft: "1", ratioRight: "100" }, unsimplified: { ratioLeft: "2", ratioRight: "200", working: "5 : 500 = 2 : 200" },
  decimalRatio: { ratioLeft: "0,01", ratioRight: "1" }, wrongRatio: { ratioLeft: "1", ratioRight: "50" }, missingRatio: { ratioLeft: "1" },
  enlargement: { ratioLeft: "5", ratioRight: "1" }, reversed: { ratioLeft: "1", ratioRight: "5" },
  length: { value: "5,00", unit: "m" }, drawing: { value: "6", unit: "cm" }, small: { value: "3,5", unit: "m" },
  large: { value: "8.75", unit: "cm" }, missingUnit: { value: "5" }, workingOnly: { working: "5 × 100 = 500 cm = 5 m" },
  zero: { value: "0", unit: "m" }, map: { value: "0,4", unit: "km" },
};
const statuses = ["correct", "partial", "partial", "wrong", "wrong", "unanswered", "correct", "wrong", "correct", "wrong", "correct", "partial", "partial", "wrong", "wrong", "correct"];
const settings = { ...DEFAULT_SCALE_SETTINGS, taskType: "mixed" as const, level: "advanced" as const, taskCount: tasks.length };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: ScaleWorksheet = { version: 1, kind: "scale", language, title: "Scale", instructions: "Solve", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`scale feedback distinguishes equivalent ratios from wrong fields (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const common = getMeasurementCopy(language), copy = getScaleCopy(language);
    const grade = gradeScaleWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [5, 4, 6, 1, 51]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".scale-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), textarea:not([readonly]), select:not([disabled]), .length-key").length, 0);
      for (const index of [1, 2]) {
        assert.deepEqual(items.eq(index).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["partial", "partial"]);
        assert.equal(items.eq(index).find("[aria-invalid]").length, 0);
        assert.ok(items.eq(index).find(".length-result").text().includes(copy.ratioPartial));
      }
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(4).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.deepEqual(items.eq(9).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
      assert.deepEqual(items.eq(11).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(12).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.equal(items.eq(1).find("input").first().attr("value"), "2");
      assert.equal(items.eq(1).find("input").last().attr("value"), "200");
      assert.equal(items.eq(1).find("textarea").text(), answers.unsimplified.working);
      assert.equal(items.eq(13).find("textarea").text(), answers.workingOnly.working);
      assert.equal(items.eq(14).find("input").attr("value"), "0");
      assert.equal(items.eq(15).find("select option[selected]").attr("value"), "km");
      assert.equal($("textarea[aria-invalid], .scale-working [data-field-status]").length, 0);
      assert.equal($("svg[role='img']").length, tasks.length);
      items.each((index, el) => {
        const item = $(el), result = item.find(".length-result");
        if (statuses[index] === "partial") assert.ok(result.text().includes("80%"));
        if (statuses[index] !== "correct") assert.ok(result.text().includes(scaleAnswerText(tasks[index], language)));
        item.find("[data-field-status]").each((_, field) => assert.equal($(field).find("input,select").attr("aria-invalid"), $(field).attr("data-field-status") === "wrong" ? "true" : undefined));
      });
      $("input,select,.scale-task").each((_, el) => {
        const id = $(el).attr("aria-describedby"); assert.ok(id);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["5", "4", "6", "1", "51%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`scale draft and paper hide feedback and pupil answers (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".scale-task, svg[role='img']").length, tasks.length * 2);
      if (printMode) {
        assert.equal($("input, textarea, select").length, 0);
        assert.equal($(".scale-print-ratio").length, 8);
        assert.equal($(".scale-blank").length, 8);
      }
    }
  });
}

test("individual ratio hints use canonical parsing instead of accepting invalid number syntax", () => {
  const worksheet: ScaleWorksheet = { version: 1, kind: "scale", language: "nb", title: "Scale", instructions: "Solve", settings: { ...settings, taskCount: 1 }, tasks: [ratio], showAnswerKey: false };
  for (const ratioLeft of ["2", "1e0", "0"]) {
    const answer = { ratioLeft, ratioRight: "100" };
    assert.equal(gradeScaleTask(ratio, answer).points, 0);
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ base: answer }} readOnly showAutoCheck />));
    assert.deepEqual($("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
  }
});

test("multiple scale views keep feedback descriptions unique", () => {
  const worksheet: ScaleWorksheet = { version: 1, kind: "scale", language: "nb", title: "Scale", instructions: "Solve", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
