import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_VOLUME_SETTINGS, formatVolumeNumber, getVolumeCopy, gradeVolumeWorksheet, volumeAnswerText, volumeExpected, type VolumeTask, type VolumeWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/volume/VolumeWorksheetView").default as typeof import("@/components/generators/math/volume/VolumeWorksheetView").default;
const base: VolumeTask = { id: "base", type: "calculate", shape: "cuboid", length: 2, width: 3, height: 4, lengthUnit: "cm" };
const tasks: VolumeTask[] = [
  { ...base, id: "count", type: "count_cubes", shape: "cube", length: 2, width: 2, height: 2 },
  { ...base, id: "cylinderUnit", shape: "cylinder", length: 1.5, width: 1.5, height: 2.5 },
  { ...base, id: "missingUnit", type: "missing_measure" },
  { ...base, id: "wrongValue" },
  { ...base, id: "litres", type: "word_problems", lengthUnit: "dm", context: "aquarium" },
  { ...base, id: "unitOnly", type: "missing_measure", shape: "cube", length: 3, width: 3, height: 3 },
  { ...base, id: "workingOnly" },
  { ...base, id: "blank", type: "count_cubes" },
  { ...base, id: "zero" },
  { ...base, id: "cylinder", shape: "cylinder", length: 2, width: 2, height: 5, lengthUnit: "m" },
  { ...base, id: "height", type: "missing_measure", shape: "cylinder", length: 1.5, width: 1.5, height: 2.5, lengthUnit: "dm" },
];
const answers = {
  count: { value: "8", unit: "cm3", working: "2 × 2 × 2" },
  cylinderUnit: { value: "17,66", unit: "m3" }, missingUnit: { value: "4", unit: "" },
  wrongValue: { value: "23", unit: "cm3" }, litres: { value: "24", unit: "dm3" },
  unitOnly: { value: "", unit: "cm" }, workingOnly: { working: "2 × 3 × 4" },
  zero: { value: "0", unit: "cm3" }, cylinder: { value: "62.80", unit: "m3" }, height: { value: "2,5", unit: "dm" },
};
const statuses = ["correct", "partial", "partial", "wrong", "partial", "wrong", "wrong", "unanswered", "wrong", "correct", "correct"];
const settings = { ...DEFAULT_VOLUME_SETTINGS, taskType: "mixed" as const, shapes: ["cube", "cuboid", "cylinder"] as VolumeTask["shape"][], taskCount: tasks.length, allowDecimals: true };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: VolumeWorksheet = { version: 1, kind: "volume", language, title: "Volume", instructions: "Solve", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`volume feedback separates values and units; working stays teacher-assessed (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const common = getMeasurementCopy(language), copy = getVolumeCopy(language);
    const grade = gradeVolumeWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 3, 4, 1, 49]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".volume-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), textarea:not([readonly]), select:not([disabled]), .length-key").length, 0);
      assert.deepEqual(items.eq(1).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(2).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
      assert.deepEqual(items.eq(5).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["unanswered", "correct"]);
      assert.equal(items.eq(1).find("input").attr("value"), "17,66");
      assert.equal(items.eq(1).find("select option[selected]").attr("value"), "m3");
      assert.equal(items.eq(8).find("input").attr("value"), "0");
      assert.equal(items.eq(0).find("textarea").text(), answers.count.working);
      assert.equal(items.eq(6).find("textarea").text(), answers.workingOnly.working);
      assert.equal($("textarea[aria-invalid], .volume-working [data-field-status]").length, 0);
      assert.equal($("svg[role='img']").length, tasks.length);
      items.each((index, el) => {
        const item = $(el), result = item.find(".length-result");
        if (statuses[index] === "partial") { assert.ok(result.text().includes("80%")); assert.ok(result.text().includes(copy.partial)); }
        if (statuses[index] !== "correct") assert.ok(result.text().includes(volumeAnswerText(tasks[index], language)));
        item.find("[data-field-status]").each((_, field) => {
          const status = $(field).attr("data-field-status");
          assert.equal($(field).find("input,select").attr("aria-invalid"), status === "wrong" ? "true" : undefined);
        });
      });
      assert.ok(items.eq(3).find('[data-field-status="wrong"] small').text().includes(formatVolumeNumber(volumeExpected(tasks[3]), language)));
      $("input,select,.volume-task").each((_, el) => {
        const id = $(el).attr("aria-describedby"); assert.ok(id);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "3", "4", "1", "49%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`volume draft and paper do not expose feedback or teacher key (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".volume-task").length, tasks.length);
      assert.equal($("svg[role='img']").length, tasks.length);
      if (printMode) {
        assert.equal($("input, textarea, select").length, 0);
        assert.equal($(".volume-blank, .volume-lines").length, tasks.length * 2);
      }
    }
  });
}

test("multiple volume views keep feedback descriptions unique", () => {
  const worksheet: VolumeWorksheet = { version: 1, kind: "volume", language: "nb", title: "Volume", instructions: "Solve", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
