import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { DEFAULT_SEQUENCES_SETTINGS, figureTask, gradeSequencesTask, rational, readSequencesAnswer, type SequencesTask, type SequencesWorksheet } from "./worksheet";
import { numberLineAnswerParts } from "../number-line/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/sequences/SequencesWorksheetView").default as typeof import("@/components/generators/math/sequences/SequencesWorksheetView").default;
const Support = require("../../../components/generators/math/sequences/SequenceSupport").default as typeof import("@/components/generators/math/sequences/SequenceSupport").default;
const task: SequencesTask = { id: "fraction", type: "continue", notation: "fraction", alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", start: rational(1, 4), rule: { kind: "add", a: rational(1, 4), b: rational(0) }, hidden: [4, 5], figure: null, size: 1 };
const sheet: SequencesWorksheet = { version: 1, kind: "sequences", language: "nb", title: "Tallrekker", instructions: "Fortsett rekken", tasks: [task], settings: { ...DEFAULT_SEQUENCES_SETTINGS, numberType: "fraction", taskCount: 1, showSupport: true }, showAnswerKey: true };

test("old answers and incomplete fraction drafts round-trip; format metadata does not earn points", () => {
  const old = { fields: { 4: "1,25", 5: "6/4" }, cells: [1], working: "Egen forklaring" };
  assert.deepEqual(readSequencesAnswer(old), old);
  const draft = { ...old, fields: { 4: "-/", 5: "/8" }, formats: { 4: "fraction", 5: "decimal" } };
  assert.deepEqual(readSequencesAnswer(JSON.parse(JSON.stringify(draft))), draft);
  assert.deepEqual(readSequencesAnswer({ formats: { 4: "fraction", 5: "percent", a: "decimal", foreign: "fraction" } }), { fields: {}, cells: [], working: "", formats: { 4: "fraction", a: "decimal" } });
  assert.equal(gradeSequencesTask(task, { formats: { 4: "decimal" } }).isAnswered, false);
  assert.equal(gradeSequencesTask(task, { ...old, formats: { 4: "decimal", 5: "fraction" } }).points, 1);
  assert.equal(gradeSequencesTask(task, { fields: { 4: "10/8", 5: "1" }, formats: { 4: "fraction", 5: "decimal" } }).points, .5);
  assert.equal(gradeSequencesTask(task, { fields: { 4: "1/0", 5: "" } }).points, 0);
});

for (const language of ["nb", "en", "pt"] as const) {
  test(`fraction terms, fields, support and key use stacked notation (${language})`, () => {
    const $ = load(renderToStaticMarkup(<View worksheet={{ ...sheet, language }} />));
    assert.equal($(".sequences-strip .number-line-fraction").length, 3);
    assert.equal($(".sequences-strip input").length, 0);
    assert.equal($(".sequences-fraction-answers .number-line-fraction-input").length, 2);
    assert.equal($(".number-line-format button").length, 4);
    assert.equal($('.number-line-format button[aria-pressed="true"]').length, 2);
    assert.equal($(".sequences-support-fraction").length, 3);
    assert.ok(!$(".sequences-strip,.sequences-line,.sequences-note").text().includes("/"));
    $("input").each((_, input) => {
      const id = $(input).attr("id");
      assert.ok(id && $(input).attr("aria-label"));
      assert.equal($("label").filter((_, label) => $(label).attr("for") === id).length, 1);
    });
    const paper = load(renderToStaticMarkup(<View worksheet={{ ...sheet, language }} printMode />));
    assert.equal(paper("input,textarea,button").length, 0);
    assert.equal(paper(".sequences-paper-fraction").length, 2);
    assert.ok(paper(".sequences-key .number-line-fraction").length >= 2);
    assert.equal(paper(".sequences-key").text().includes("/"), false);
    const withoutKey = load(renderToStaticMarkup(<View worksheet={{ ...sheet, language, showAnswerKey: false }} printMode />));
    assert.equal(withoutKey(".sequences-key").length, 0);
    assert.equal(withoutKey(".sequences-support-fraction").length, 3);
  });

  test(`student and teacher retain decimal choice, raw fractions and field feedback (${language})`, () => {
    const answers = { fraction: { fields: { 4: "1,25", 5: "2/4" }, formats: { 4: "decimal", 5: "fraction" }, working: "Syntetisk forklaring" } };
    for (const showSummary of [true, false]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...sheet, language }} answersByTaskId={answers} readOnly showAutoCheck showSummary={showSummary} />));
      assert.equal($(".sequences-task").attr("data-answer-status"), "partial");
      assert.deepEqual($("input").toArray().map(el => $(el).attr("value")), ["1,25", "2", "4"]);
      assert.equal($(".sequences-answer-preview").first().text(), "1,25");
      assert.equal($(".sequences-answer-preview .number-line-fraction").length, 1);
      assert.equal($("input[aria-invalid=true]").length, 2);
      assert.equal($(".number-line-format").length, 0);
      assert.ok($(".length-result .number-line-fraction").length >= 2);
      assert.equal($(".length-result").text().includes("/"), false);
      assert.equal($("textarea").text(), answers.fraction.working);
    }
    const legacy = load(renderToStaticMarkup(<View worksheet={{ ...sheet, language }} answersByTaskId={{ fraction: { fields: { 4: "1,25", 5: "6/4" } } }} readOnly />));
    assert.equal(legacy(".number-line-decimal-input input").attr("value"), "1,25");
    assert.deepEqual(legacy(".number-line-fraction-input input").toArray().map(el => legacy(el).attr("value")), ["6", "4"]);
  });
}

test("fraction rule parameters and support tables are stacked; figure counts remain whole numbers", () => {
  const rule: SequencesTask = { ...task, type: "rule", notation: "whole", start: rational(32), hidden: [], rule: { kind: "multiply", a: rational(1, 2), b: rational(0) } };
  const $ = load(renderToStaticMarkup(<View worksheet={{ ...sheet, tasks: [rule, figureTask("figure", "squares", 1, "nb")] }} />));
  assert.equal($(".sequences-task").eq(0).find(".number-line-fraction-input").length, 1);
  assert.equal($(".sequences-figure-task .number-line-answer-input").length, 0);
  assert.equal($(".sequences-figure-task input").length, 2);
  const support = load(renderToStaticMarkup(<Support task={{ ...task, rule: { kind: "alternate", a: rational(1, 4), b: rational(1, 2) } }} language="nb" />));
  assert.ok(support(".sequences-table .number-line-fraction").length > 0);
  assert.equal(support(".sequences-table").text().includes("/"), false);
  assert.equal(support("td").filter((_, el) => support(el).text() === "?").length, 2);
});

test("decimal display respects sequences precision without changing exact grading or Tallinje defaults", () => {
  const value = { value: "1/3", format: "decimal" as const };
  assert.equal(numberLineAnswerParts(value, "decimal", "nb", 6).decimal, "0,333333");
  assert.equal(numberLineAnswerParts(value, "decimal", "nb", 6).rounded, true);
  assert.equal(numberLineAnswerParts(value, "decimal", "nb").decimal, "0,33333333");
  const thirds = { ...task, start: rational(1, 3), rule: { kind: "add" as const, a: rational(1, 3), b: rational(0) } };
  assert.equal(gradeSequencesTask(thirds, { fields: { 4: "5/3", 5: "2" }, formats: { 4: "decimal" } }).points, 1);
  assert.equal(gradeSequencesTask(thirds, { fields: { 4: "1,666667", 5: "2" } }).points, .5);
});
