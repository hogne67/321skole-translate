import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { gradeFractionWorksheet } from "./gradeWorksheet";
import { getFractionCopy } from "./uiCopy";
import type { FractionWorksheet } from "./types";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/fractions/FractionWorksheetView").default as typeof import("@/components/generators/math/fractions/FractionWorksheetView").default;

for (const language of ["nb", "en", "pt"] as const) {
  const copy = getFractionCopy(language);
  const worksheet: FractionWorksheet = {
    title: "Fractions", language, level: "grade_2_4", topic: "mixed", difficulty: "easy",
    instructions: "Test", showAnswerKey: true,
    tasks: ["shade_fraction", "write_fraction", "choose_fraction", "write_fraction", "shade_fraction"].map((type, i) => ({
      id: String(i + 1), type: type as FractionWorksheet["tasks"][number]["type"], prompt: "Test", visual: "rectangle",
      fraction: { numerator: 1, denominator: 2 }, shadedParts: 1, answer: "1/2", options: ["1/2", "1/3", "1/4"],
    })),
  };
  const answers = { "1": { selectedParts: [0] }, "2": "2/4", "3": "1/3", "4": "1/" };
  test(`fraction feedback agrees with submission grading, including incomplete fractions (${language})`, () => {
    const auto = gradeFractionWorksheet(worksheet, answers);
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck variant="embedded" />));
    assert.deepEqual($("article").toArray().map(el => $(el).attr("data-answer-status")), ["correct", "correct", "wrong", "wrong", "unanswered"]);
    assert.equal(auto.correctAuto, 2);
    assert.equal(auto.wrongAuto, 2);
    assert.equal(auto.unansweredAuto, 1);
    assert.ok($(".fraction-auto-summary").text().includes("40%"));
    assert.equal($(".fraction-auto-summary .text-3xl").length, 4);
    assert.equal($(".fraction-auto-summary").attr("tabindex"), "-1");
    assert.equal($(".fraction-auto-summary").attr("aria-label"), copy.autoSummaryTitle);
    assert.ok($("article").eq(4).text().includes(copy.correctAnswerLabel));
    assert.equal($("article").eq(4).find("svg").length, 2);
    assert.ok($("article").eq(2).find('button[aria-pressed="true"]').hasClass("bg-red-50"));
    assert.equal($(".fraction-answer-key").length, 0);
    $("article").each((_, el) => assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1));
  });
  test(`drafts and paper have no correction markers or leaked answers (${language})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} showAnswerKey={false} variant="embedded" />));
      assert.equal($("[data-answer-status], .fraction-auto-summary, .fraction-feedback").length, 0);
      assert.equal($("article").length, 5);
    }
  });
  test(`teacher can reuse the feedback without duplicating the result summary (${language})`, () => {
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} showAutoCheck showSummary={false} readOnly variant="embedded" />));
    assert.equal($(".fraction-auto-summary").length, 0);
    assert.equal($("[data-answer-status]").length, 5);
    assert.equal($("button:not([disabled])").length, 0);
    $("input").each((_, el) => assert.equal($(el).closest("fieldset[disabled]").length, 1));
  });
}
