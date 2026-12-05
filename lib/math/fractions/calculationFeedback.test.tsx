import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { gradeFractionWorksheet } from "./gradeWorksheet";
import { getFractionCopy } from "./uiCopy";
import { getCalculationCopy } from "./calculationCopy";
import type { FractionTask, FractionWorksheet } from "./types";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/fractions/FractionWorksheetView").default as typeof import("@/components/generators/math/fractions/FractionWorksheetView").default;

for (const language of ["nb", "en", "pt"] as const) {
  const copy = getFractionCopy(language), calc = getCalculationCopy(language);
  const operations = ["addition", "subtraction", "multiplication", "division", "addition", "subtraction"] as const;
  const tasks: FractionTask[] = operations.map((operation, i) => ({
    id: i === 5 ? "" : String(i + 1), type: "calculate_fraction", prompt: "Calculate", visual: "bar",
    fraction: { numerator: 1, denominator: 2 },
    answer: ["1/2", "1/2", "1/4", "2", "1", "1/2"][i],
    calculation: { operation,
      left: operation === "subtraction" ? { numerator: 3, denominator: 4 } : operation === "addition" && i === 0 ? { numerator: 1, denominator: 4 } : { numerator: 1, denominator: 2 },
      right: operation === "multiplication" || i === 4 ? { numerator: 1, denominator: 2 } : { numerator: 1, denominator: 4 },
    },
  }));
  const worksheet: FractionWorksheet = {
    title: "Fraction arithmetic", instructions: "Calculate", language, level: "grade_5_7", topic: "calculation", difficulty: "easy", showAnswerKey: true,
    calculation: { operation: "mixed", denominatorMode: "varied", denominatorMin: 2, denominatorMax: 4, requireReduced: true }, tasks,
  };
  const answers = { "1": "1/2", "2": "2/4", "3": "1/2", "5": "1/1", "task-5": "1/" };

  for (const role of ["student", "teacher"]) {
    test(`fraction arithmetic preserves partial credit and per-task feedback for ${role} (${language})`, () => {
      const before = structuredClone({ worksheet, answers });
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} variant="embedded" />));
      const expected = ["correct", "partial", "wrong", "unanswered", "correct", "wrong"];
      assert.deepEqual($("article").toArray().map(el => $(el).attr("data-answer-status")), expected);
      assert.equal($(".fraction-calculation-summary").length, role === "student" ? 1 : 0);
      assert.equal($(".fraction-calculation-feedback").length, 6);
      assert.ok($("article").eq(1).text().includes(calc.partial));
      assert.ok($("article").eq(1).text().includes(calc.reduceFeedback));
      assert.ok($("article").eq(1).text().includes("50%"));
      assert.deepEqual($("article").eq(1).find("input").toArray().map(el => $(el).val()), ["2", "4"]);
      assert.ok($("article").eq(3).text().includes(calc.unanswered));
      assert.equal($("article").eq(3).find('.fraction-calculation-feedback [aria-label="2/1"]').length, 1);
      assert.ok($("article").eq(5).text().includes(calc.wrong));
      $("article").each((_, el) => {
        const description = $(el).attr("aria-describedby");
        assert.ok(description);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === description).length, 1);
      });
      assert.equal($("fieldset[disabled]").length, 6);
      assert.equal($(".fraction-answer-key, svg").length, 0);
      const grade = gradeFractionWorksheet(worksheet, answers);
      assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [2, 1, 2, 1, 42]);
      if (role === "student") {
        assert.equal($(".fraction-calculation-summary").attr("aria-label"), copy.autoSummaryTitle);
        assert.equal($(".fraction-calculation-summary").attr("tabindex"), "-1");
        assert.equal($(".fraction-calculation-summary .text-3xl").length, 5);
        assert.ok($(".fraction-calculation-summary").text().includes("42%"));
      }
      assert.deepEqual({ worksheet, answers }, before);
    });
  }

  test(`unreduced equivalent answers are correct when reduction is optional (${language})`, () => {
    const sheet = { ...worksheet, calculation: { ...worksheet.calculation!, requireReduced: false } };
    const $ = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} showAutoCheck variant="embedded" />));
    assert.equal($("article").eq(1).attr("data-answer-status"), "correct");
    assert.ok(!$("article").eq(1).text().includes(calc.reduceFeedback));
    assert.equal(gradeFractionWorksheet(sheet, answers).percentAuto, 50);
  });

  test(`drafts and paper contain no correction or unexpected answer key (${language})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} showAnswerKey={false} variant="embedded" />));
      assert.equal($("[data-answer-status], .fraction-calculation-feedback, .fraction-calculation-summary, .fraction-answer-key").length, 0);
      assert.equal($("article").length, 6);
      if (printMode) assert.equal($(".fraction-calculation-blank").length, 6);
    }
  });
}
