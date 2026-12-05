import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { factorPairs, getFactorizationCopy, gradeFactorizationWorksheet, type FactorizationTask, type FactorizationWorksheet } from "./worksheet";
import { factorPairFeedback, factorTreeFeedback } from "./answerFeedback";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/factorization/FactorizationWorksheetView").default as typeof import("@/components/generators/math/factorization/FactorizationWorksheetView").default;
const tasks: FactorizationTask[] = [
  { id: "pairs", type: "factor_pairs", number: 24, givenFactor: null },
  { id: "pairerrors", type: "factor_pairs", number: 24, givenFactor: null },
  { id: "missing", type: "missing_factor", number: 72, givenFactor: 8 },
  { id: "prime", type: "prime_factors", number: 72, givenFactor: null },
  { id: "primepartial", type: "prime_factors", number: 72, givenFactor: null },
  { id: "tree", type: "factor_tree", number: 12, givenFactor: null },
  { id: "treeerror", type: "factor_tree", number: 12, givenFactor: null },
  { id: "blank", type: "factor_tree", number: 12, givenFactor: null },
  { id: "unfinished", type: "factor_tree", number: 72, givenFactor: null },
];
const answers = {
  pairs: { pairs: factorPairs(24).toReversed().map(([left, right]) => ({ left: String(right), right: String(left) })) },
  pairerrors: { pairs: [{ left: "1", right: "24" }, { left: "2", right: "12" }, { left: "12", right: "2" }, { left: "4", right: "7" }] },
  missing: { value: "0" }, prime: { value: "3² × 2^3" }, primepartial: { value: "2 × 2 × 18" },
  tree: { nodes: { r0: "3", r1: "4", r10: "2", r11: "2" } },
  treeerror: { nodes: { r0: "3", r1: "4", r10: "2", r11: "3" } },
  unfinished: { nodes: { r0: "2", r1: "36" } },
};

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) for (const showPowers of [false, true]) {
  const worksheet: FactorizationWorksheet = { version: 1, kind: "factorization", language, title: "Factorisation", instructions: "Solve",
    settings: { taskType: "mixed", maximum: 100, taskCount: tasks.length, showSupport, showPowers }, tasks, showAnswerKey: true };
  test(`factorization feedback accepts alternative pairs, powers and trees (${language}/support=${showSupport}/powers=${showPowers})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradeFactorizationWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 4, 1, 1, 50]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".factorization-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), ["correct", "partial", "wrong", "correct", "partial", "correct", "partial", "unanswered", "partial"]);
      assert.equal($("input:not([readonly]), button, .length-key").length, 0);
      assert.equal(items.eq(0).find('.factor-pair-row[data-field-status="correct"]').length, 4);
      assert.deepEqual(items.eq(1).find('.factor-pair-row').toArray().map(el => $(el).attr("data-field-status")), ["correct", "correct", "wrong", "wrong"]);
      assert.ok(items.eq(1).find('.factor-pair-row').eq(2).text().includes(getFactorizationCopy(language).pairDuplicate));
      assert.ok(items.eq(1).find(".length-result").text().includes("50%"));
      assert.equal(items.eq(2).find("input").attr("value"), "0");
      assert.equal(items.eq(2).find("input").attr("aria-invalid"), "true");
      assert.equal(items.eq(3).find("input").attr("value"), "3² × 2^3");
      assert.ok(items.eq(4).find(".length-result").text().includes("40%"));
      assert.equal(items.eq(5).find('.factor-tree-field[data-field-status="correct"]').length, 4);
      assert.deepEqual(items.eq(6).find('.factor-tree-field').toArray().map(el => $(el).attr("data-field-status")), ["correct", "correct", "wrong", "wrong"]);
      assert.equal(items.eq(6).find('[data-node-status="wrong"]').length, 2);
      assert.deepEqual(items.eq(6).find('.factor-tree-field input').toArray().map(el => $(el).attr("value")), ["3", "4", "2", "3"]);
      assert.ok(items.eq(6).find("small").text().includes(getFactorizationCopy(language).treeProduct.replace("{number}", "4")));
      assert.equal(items.eq(7).find('.factor-tree-field[data-field-status="unanswered"]').length, 2);
      assert.ok(items.eq(8).find("small").text().includes(getFactorizationCopy(language).treeSplit));
      assert.ok(items.eq(8).find(".length-result").text().includes("22%"));
      $("input, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "4", "1", "1", "50%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`factorization draft and paper hide correction and student entries (${language}/support=${showSupport}/powers=${showPowers})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [data-node-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".factorization-task").length, tasks.length);
      if (printMode) {
        assert.equal($("input, button").length, 0);
        assert.equal($(".factor-pair-blank").length, 16);
        assert.equal($(".factor-tree-field").length, 0);
      }
    }
  });
}

test("pair feedback distinguishes empty and incomplete rows, duplicates and invalid products", () => {
  assert.deepEqual(factorPairFeedback(12, [{ left: "", right: "" }, { left: "3", right: "" }, { left: "4", right: "3" }, { left: "3", right: "4" }, { left: "1", right: "0" }]).map(row => [row.status, row.reason]), [["unanswered", undefined], ["unanswered", "incomplete"], ["correct", undefined], ["wrong", "duplicate"], ["wrong", "product"]]);
});
test("tree feedback never marks a locally valid branch as fully correct below an invalid ancestor", () => {
  const feedback = factorTreeFeedback(12, { r0: "8", r1: "8", r00: "2", r01: "4", r010: "2", r011: "2" });
  assert.equal(feedback.r0.status, "wrong");
  assert.equal(feedback.r00.reason, "upstream");
  assert.equal(feedback.r010.status, "partial");
  assert.equal(factorTreeFeedback(12, { r0: "3", r1: "4" }).r1.reason, "split");
  assert.equal(factorTreeFeedback(12, { r0: "1", r1: "12" }).r0.status, "wrong");
});
test("multiple factorization views keep all feedback descriptions unique", () => {
  const worksheet: FactorizationWorksheet = { version: 1, kind: "factorization", language: "nb", title: "Factorisation", instructions: "Solve",
    settings: { taskType: "mixed", maximum: 100, taskCount: tasks.length, showSupport: false, showPowers: false }, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} answersByTaskId={answers} showAutoCheck /><View worksheet={worksheet} answersByTaskId={answers} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
});
