import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { getPlaceValueCopy, gradePlaceValueWorksheet, placeValueTaskAnswer, type PlaceValueAnswer, type PlaceValueTask, type PlaceValueWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/place-value/PlaceValueWorksheetView").default as typeof import("@/components/generators/math/place-value/PlaceValueWorksheetView").default;

for (const language of ["nb", "en", "pt"] as const) for (const showPlaceValueTable of [false, true]) for (const decimalPlaces of [0, 3] as const) {
  const scale = 10 ** decimalPlaces, number = decimalPlaces ? 304007 : 304;
  const tasks: PlaceValueTask[] = [
    { id: "expand", type: "expand", scaledValue: 3420 * scale, targetExponent: null },
    { id: "partial", type: "expand", scaledValue: 3420 * scale, targetExponent: null },
    { id: "composewrong", type: "compose", scaledValue: number, targetExponent: null },
    { id: "zero", type: "digit_value", scaledValue: 402 * scale, targetExponent: 1 },
    { id: "missing", type: "missing_part", scaledValue: number, targetExponent: decimalPlaces ? -3 : 0 },
    { id: "duplicate", type: "expand", scaledValue: 3420 * scale, targetExponent: null },
    { id: "total", type: "expand", scaledValue: 3420 * scale, targetExponent: null },
    { id: "compose", type: "compose", scaledValue: number, targetExponent: null },
  ];
  const table = Array.from({ length: 6 + decimalPlaces }, () => "9");
  const answers: Record<string, Partial<PlaceValueAnswer>> = {
    expand: { value: "20 + 3000 + 400 + 0", table }, partial: { value: "3000 + 40 + 20", table },
    composewrong: { value: decimalPlaces ? "304.07" : "305", table }, zero: { value: "0,000", table },
    missing: { table }, duplicate: { value: "3000 + 400 + 20 + 20", table }, total: { value: "3420", table },
    compose: { value: decimalPlaces ? "304,0070" : "+304.000", table },
  };
  const worksheet: PlaceValueWorksheet = { version: 1, kind: "place_value", language, title: "Place value", instructions: "Solve",
    settings: { taskType: "mixed", integerDigits: 6, decimalPlaces, taskCount: 8, showPlaceValueTable }, tasks, showAnswerKey: true };
  test(`place value feedback preserves expansion credit and ungraded support (${language}/table=${showPlaceValueTable}/decimals=${decimalPlaces})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradePlaceValueWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 2, 2, 1, 55]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".place-value-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), ["correct", "partial", "wrong", "correct", "unanswered", "partial", "wrong", "correct"]);
      assert.equal($("input:not([readonly]), .length-key").length, 0);
      assert.equal(items.eq(0).find(".place-value-answer input").attr("value"), "20 + 3000 + 400 + 0");
      assert.equal(items.eq(1).find(".place-value-answer input").attr("data-field-status"), "partial");
      assert.ok(items.eq(1).find(".length-result").text().includes("67%"));
      assert.ok(items.eq(1).find(".length-result").text().includes(placeValueTaskAnswer(tasks[1], worksheet.settings, language)));
      assert.ok(items.eq(5).find(".length-result").text().includes("75%"));
      assert.equal(items.eq(2).find('.place-value-answer input[aria-invalid="true"]').length, 1);
      assert.equal(items.eq(3).find(".place-value-answer input").attr("value"), "0,000");
      assert.equal(items.eq(3).find("mark").text(), "0");
      assert.equal(items.eq(4).find(".place-value-answer input").attr("data-field-status"), "unanswered");
      assert.equal($(".place-value-table input[aria-invalid], .place-value-table [data-field-status]").length, 0);
      assert.equal($(".place-value-table").length, showPlaceValueTable ? 8 : 0);
      if (showPlaceValueTable) {
        assert.deepEqual(items.eq(0).find(".place-value-table input").toArray().map(el => $(el).attr("value")), table);
        assert.deepEqual(items.eq(4).find(".place-value-table input").toArray().map(el => $(el).attr("value")), table);
        assert.equal($(".place-value-hint").text(), getPlaceValueCopy(language).tableHelp);
      }
      $(".place-value-answer input, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "2", "2", "1", "55%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`place value draft and paper hide corrections and entered support digits (${language}/table=${showPlaceValueTable}/decimals=${decimalPlaces})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".place-value-task").length, 8);
      if (printMode) {
        assert.equal($("input, button").length, 0);
        assert.equal($(".place-value-cell-space").length, showPlaceValueTable ? 8 * table.length : 0);
      }
    }
  });
}

test("multiple place-value views keep result descriptions unique", () => {
  const worksheet: PlaceValueWorksheet = { version: 1, kind: "place_value", language: "nb", title: "Place value", instructions: "Solve",
    settings: { taskType: "expand", integerDigits: 3, decimalPlaces: 0, taskCount: 1, showPlaceValueTable: false }, tasks: [{ id: "one", type: "expand", scaledValue: 0, targetExponent: null }], showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
