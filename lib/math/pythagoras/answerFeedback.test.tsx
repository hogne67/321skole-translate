import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_PYTHAGORAS_SETTINGS, getPythagorasCopy, gradePythagorasWorksheet, pythagorasAnswerText, type PythagorasTask, type PythagorasWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/pythagoras/PythagorasWorksheetView").default as typeof import("@/components/generators/math/pythagoras/PythagorasWorksheetView").default;
const base: PythagorasTask = { id: "base", type: "hypotenuse", a: 3, b: 4, c: 5, missing: "c", unit: "cm", orientation: 0, mirrored: false };
const root = { ...base, a: 2, b: 3, c: Math.sqrt(13) };
const tasks: PythagorasTask[] = ([
  { ...base, id: "correct" }, { ...root, id: "rootUnit" },
  { ...base, id: "missingUnit", type: "leg", missing: "a" },
  { ...base, id: "wrongValue", type: "leg", missing: "b" },
  { ...base, id: "word", type: "word_problems", missing: "a", unit: "m", context: "ladder_height" },
  { ...base, id: "yes", type: "check_triangle", missing: null },
  { ...base, id: "wrongCheck", type: "check_triangle", missing: null, c: 6 },
  { ...base, id: "blankCheck", type: "check_triangle", missing: null },
  { ...base, id: "workingOnly" }, { ...base, id: "unitOnly" }, { ...base, id: "zero" },
  { ...root, id: "rounded" }, { ...root, id: "below" }, { ...base, id: "blank" },
  { ...base, id: "no", type: "check_triangle", missing: null, c: 6 },
] satisfies PythagorasTask[]).map((task, index) => ({ ...task, orientation: (index % 4) as PythagorasTask["orientation"], mirrored: index % 2 === 1 }));
const answers = {
  correct: { value: "5", unit: "cm", working: "3² + 4² = 25" }, rootUnit: { value: String(Math.sqrt(13)), unit: "m" },
  missingUnit: { value: "3", unit: "" }, wrongValue: { value: "5", unit: "cm" }, word: { value: "3,00", unit: "m" },
  yes: { value: "yes", unit: "m" }, wrongCheck: { value: "yes" }, workingOnly: { working: "3² + 4² = 25" }, unitOnly: { unit: "cm" },
  zero: { value: "0", unit: "cm" }, rounded: { value: "3,61", unit: "cm" }, below: { value: "3.60", unit: "cm" }, no: { value: "no" },
};
const statuses = ["correct", "partial", "partial", "wrong", "correct", "correct", "wrong", "unanswered", "wrong", "wrong", "wrong", "correct", "wrong", "unanswered", "correct"];
const settings = { ...DEFAULT_PYTHAGORAS_SETTINGS, taskType: "mixed" as const, level: "roots" as const, taskCount: tasks.length };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: PythagorasWorksheet = { version: 1, kind: "pythagoras", language, title: "Pythagoras", instructions: "Solve", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`Pythagoras separates length/unit feedback and grades yes/no together (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const common = getMeasurementCopy(language), copy = getPythagorasCopy(language);
    const grade = gradePythagorasWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [5, 2, 6, 2, 44]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".pythagoras-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), textarea:not([readonly]), select:not([disabled]), .length-key").length, 0);
      assert.deepEqual(items.eq(1).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(2).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["wrong", "correct"]);
      assert.deepEqual(items.eq(9).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["unanswered", "correct"]);
      assert.equal(items.eq(1).find("input").attr("value"), answers.rootUnit.value);
      assert.equal(items.eq(10).find("input").attr("value"), "0");
      assert.equal(items.eq(11).find("input").attr("value"), "3,61");
      assert.equal(items.eq(12).find("input").attr("value"), "3.60");
      assert.equal(items.eq(0).find("textarea").text(), answers.correct.working);
      assert.equal(items.eq(8).find("textarea").text(), answers.workingOnly.working);
      assert.equal($("textarea[aria-invalid], .pythagoras-working [data-field-status]").length, 0);
      assert.equal($("svg[role='img']").length, tasks.length);
      for (const index of [5, 6, 7, 14]) {
        assert.equal(items.eq(index).find("select").length, 1);
        assert.equal(items.eq(index).find("input").length, 0);
        assert.equal(items.eq(index).find("[data-field-status]").length, 1);
      }
      assert.equal(items.eq(5).find("select option[selected]").attr("value"), "yes");
      assert.equal(items.eq(6).find("select option[selected]").attr("value"), "yes");
      assert.ok(items.eq(6).find("small").text().includes(copy.no));
      assert.ok(items.eq(7).find("small").text().includes(copy.yes));
      assert.equal(items.eq(14).find("select option[selected]").attr("value"), "no");
      items.each((index, el) => {
        const item = $(el), result = item.find(".length-result");
        if (statuses[index] === "partial") { assert.ok(result.text().includes("80%")); assert.ok(result.text().includes(copy.partial)); }
        if (statuses[index] !== "correct") assert.ok(result.text().includes(pythagorasAnswerText(tasks[index], language)));
        item.find("[data-field-status]").each((_, field) => assert.equal($(field).find("input,select").attr("aria-invalid"), $(field).attr("data-field-status") === "wrong" ? "true" : undefined));
      });
      $("input,select,.pythagoras-task").each((_, el) => {
        const id = $(el).attr("aria-describedby"); assert.ok(id);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["5", "2", "6", "2", "44%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`Pythagoras draft and paper hide corrections and pupil answers (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".pythagoras-task, svg[role='img']").length, tasks.length * 2);
      if (printMode) {
        assert.equal($("input, textarea, select").length, 0);
        assert.equal($(".pythagoras-blank, .pythagoras-lines").length, tasks.length * 2);
      }
    }
  });
}

test("multiple Pythagoras views keep feedback descriptions unique", () => {
  const worksheet: PythagorasWorksheet = { version: 1, kind: "pythagoras", language: "nb", title: "Pythagoras", instructions: "Solve", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
