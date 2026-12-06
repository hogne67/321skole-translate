import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_SEQUENCES_SETTINGS, figureTask, getSequencesCopy, gradeSequencesTask, gradeSequencesWorksheet, rational, sequencesAnswerText, sequencesExpected, type SequencesTask, type SequencesWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/sequences/SequencesWorksheetView").default as typeof import("@/components/generators/math/sequences/SequencesWorksheetView").default;
const base: SequencesTask = { id: "base", type: "continue", notation: "whole", alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ", start: rational(100), rule: { kind: "add", a: rational(100), b: rational(0) }, hidden: [4, 5], figure: null, size: 1 };
const fraction: SequencesTask = { ...base, notation: "fraction", start: rational(1, 2), rule: { kind: "add", a: rational(1, 2), b: rational(0) } };
const rule: SequencesTask = { ...fraction, type: "rule", hidden: [], rule: { kind: "alternate", a: rational(1, 2), b: rational(3, 4) } };
const tasks: SequencesTask[] = [
  { ...base, id: "whole" }, { ...fraction, id: "fraction" }, { ...rule, id: "rule" }, figureTask("square", "squares", 1, "nb"),
  { ...base, id: "roman", notation: "roman", start: rational(1), rule: { kind: "add", a: rational(1), b: rational(0) } },
  { ...base, id: "blank", notation: "letters", start: rational(24), rule: { kind: "add", a: rational(1), b: rational(0) } },
  { ...base, id: "letters", notation: "letters", start: rational(24), rule: { kind: "add", a: rational(1), b: rational(0) } },
  { ...base, id: "negative", type: "missing", notation: "negative", start: rational(-2), hidden: [1, 3], rule: { kind: "add", a: rational(1), b: rational(0) } },
  { ...base, id: "decimal", notation: "decimal", rule: { kind: "add", a: rational(1, 4), b: rational(0) } },
  figureTask("triangle", "triangles", 1, "nb"), { ...rule, id: "workingOnly" }, figureTask("cellsOnly", "rows", 2, "nb"),
  { ...rule, id: "multiply", rule: { kind: "multiply", a: rational(1, 2), b: rational(0) } },
];
const answers = {
  whole: { fields: { 4: "500", 5: "600" } }, fraction: { fields: { 4: "10/4", 5: "2" }, working: "I added halves" },
  rule: { fields: { a: "0,5", b: "" } }, square: { fields: { 3: "16", 4: "24" }, cells: [0, 1, 7] },
  roman: { fields: { 4: "5", 5: "6" } }, letters: { fields: { 4: "ø", 5: "å" } },
  negative: { fields: { 1: "−1", 3: "1" } }, decimal: { fields: { 4: "101", 5: "101,25" } },
  triangle: { fields: { 3: "10", 4: "15" }, cells: [35] }, workingOnly: { working: "The steps alternate" },
  cellsOnly: { cells: [1, 2] }, multiply: { fields: { a: "1/2" } },
};
const statuses = ["correct", "partial", "partial", "partial", "wrong", "unanswered", "correct", "correct", "correct", "correct", "wrong", "wrong", "correct"];
const settings = { ...DEFAULT_SEQUENCES_SETTINGS, taskType: "mixed" as const, level: "advanced" as const, taskCount: tasks.length };

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: SequencesWorksheet = { version: 1, kind: "sequences", language, title: "Sequences", instructions: "Solve", settings: { ...settings, showSupport }, tasks, showAnswerKey: true };
  test(`sequence feedback preserves field grading across notations and manual drawing (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const common = getMeasurementCopy(language), copy = getSequencesCopy(language);
    const grade = gradeSequencesWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [6, 3, 3, 1, 58]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".sequences-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), textarea:not([readonly]), .sequences-drawing button:not([disabled]), .length-key").length, 0);
      assert.deepEqual(items.eq(1).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(2).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "unanswered"]);
      assert.deepEqual(items.eq(3).find("[data-field-status]").toArray().map(el => $(el).attr("data-field-status")), ["correct", "wrong"]);
      assert.deepEqual(items.eq(1).find("input").toArray().map(el => $(el).attr("value")), ["10", "4", "2", "1"]);
      assert.equal(items.eq(1).find("textarea").text(), answers.fraction.working);
      assert.equal(items.eq(4).find("input").first().attr("value"), "5");
      assert.equal(items.eq(6).find("input").first().attr("value"), "ø");
      assert.equal(items.eq(12).find("input").length, 2);
      assert.equal($("textarea[aria-invalid], .sequences-drawing [data-field-status], .sequences-drawing [aria-invalid]").length, 0);
      assert.equal(items.eq(3).find('.sequences-drawing button[aria-pressed="true"]').length, 3);
      assert.equal(items.eq(9).find('.sequences-drawing button[aria-pressed="true"]').length, 1);
      assert.equal(items.eq(3).find(".sequences-manual-note").text(), copy.teacherAssessed);
      assert.equal(items.eq(3).find(".sequences-drawing").attr("aria-describedby"), items.eq(3).find(".sequences-manual-note").attr("id"));
      items.each((index, el) => {
        const item = $(el), result = item.find(".length-result");
        if (statuses[index] === "partial") { assert.ok(result.text().includes("50%")); assert.ok(result.text().includes(copy.partial)); }
        const plainResult = result.clone();
        plainResult.find(".number-line-fraction").each((_, fraction) => {
          const parts = $(fraction).children().toArray().map(part => $(part).text());
          $(fraction).replaceWith(parts.join("/"));
        });
        if (statuses[index] !== "correct") assert.ok(plainResult.text().includes(sequencesAnswerText(tasks[index], language)));
        assert.equal(item.find("[data-field-status]").length, Object.keys(sequencesExpected(tasks[index])).length);
        item.find("[data-field-status]").each((_, field) => assert.equal($(field).find("input").attr("aria-invalid"), $(field).attr("data-field-status") === "wrong" ? "true" : undefined));
      });
      $("input,.sequences-task,.sequences-drawing").each((_, el) => {
        const ids = $(el).attr("aria-describedby"); assert.ok(ids);
        for (const id of ids.split(/\s+/)) assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), common.autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["6", "3", "3", "1", "58%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`sequence draft and paper hide feedback and pupil drawings (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".sequences-task").length, tasks.length);
      if (printMode) {
        assert.equal($("input,textarea,button,.sequences-manual-note").length, 0);
        assert.equal($(".sequences-drawing span").length, 108);
      }
    }
  });
}

test("drawing marks and explanations do not alter automatic points in any pattern family", () => {
  for (const figure of ["rows", "doubling", "squares", "triangles"] as const) {
    const task = figureTask("figure", figure, figure === "rows" || figure === "doubling" ? 2 : 1, "nb");
    const fields = Object.fromEntries(Object.entries(sequencesExpected(task)).map(([key, value]) => [key, String(value.n)]));
    for (const cells of [[], [35], Array.from({ length: 36 }, (_, i) => i)]) {
      assert.equal(gradeSequencesTask(task, { fields, cells, working: "Teacher assesses this" }).points, 1);
      const worksheet: SequencesWorksheet = { version: 1, kind: "sequences", language: "nb", title: "Sequences", instructions: "Solve", settings: { ...settings, taskCount: 1 }, tasks: [task], showAnswerKey: false };
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ figure: { fields, cells } }} readOnly showAutoCheck />));
      assert.equal($(".sequences-task").attr("data-answer-status"), "correct");
      assert.equal($('.sequences-drawing button[aria-pressed="true"]').length, cells.length);
      assert.equal($(".sequences-drawing [aria-invalid]").length, 0);
    }
  }
});

test("multiple sequences views keep feedback descriptions unique", () => {
  const worksheet: SequencesWorksheet = { version: 1, kind: "sequences", language: "nb", title: "Sequences", instructions: "Solve", settings, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
