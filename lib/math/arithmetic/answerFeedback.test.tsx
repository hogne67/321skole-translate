import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import View from "@/components/generators/math/arithmetic/ArithmeticWorksheetStudentView";
import type { ArithmeticLayout, ArithmeticLanguage, ArithmeticWorksheet } from "./types";
import { UI_COPY } from "./uiCopy";

function sheet(layout: ArithmeticLayout, language: ArithmeticLanguage = "nb"): ArithmeticWorksheet {
  return { title: "Regnearter", language, level: "grade_3_4", difficulty: "easy", operation: "mixed", layout,
    instructions: "Regn ut.", showAnswerKey: false, taskCount: 4, numberRange: { min: 0, max: 50 }, tasks: [
      { id: "right", operation: "addition", left: 34, right: 46, answer: 80, expression: "34 + 46", prompt: "34 + 46 =" },
      { id: "wrong", operation: "subtraction", left: 28, right: 8, answer: 20, expression: "28 - 8", prompt: "28 - 8 =" },
      { id: "blank", operation: "multiplication", left: 3, right: 4, answer: 12, expression: "3 × 4", prompt: "3 × 4 =" },
      { id: "decimal", operation: "division", left: 7, right: 2, answer: 3.5, expression: "7 ÷ 2", prompt: "7 ÷ 2 =" },
    ] };
}
const answers = { wrong: "19", decimal: "3,5", right: "80", blank: "" };

for (const layout of ["grid", "vertical", "visual"] as const) {
  test(`${layout}: drafts and readonly previews never reveal corrections`, () => {
    for (const readOnly of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={sheet(layout)} answersByTaskId={answers} readOnly={readOnly} />));
      assert.equal($("[data-answer-status]").length, 0);
      assert.equal($("section[aria-label='Autokorrekt']").length, 0);
      assert.doesNotMatch($.text(), /Riktig svar/);
      assert.equal($("input").length, 4);
    }
  });
  for (const language of ["nb", "en", "pt"] as const) test(`${layout}/${language}: submitted answers identify correct, wrong and blank by task ID`, () => {
    const copy = UI_COPY[language].feedback;
    const $ = load(renderToStaticMarkup(<View worksheet={sheet(layout, language)} answersByTaskId={answers} readOnly showAutoCheck />));
    assert.deepEqual($("[data-answer-status]").map((_, el) => $(el).attr("data-answer-status")).get(), ["correct", "wrong", "unanswered", "correct"]);
    assert.deepEqual($("dd").map((_, el) => $(el).text()).get(), ["2", "1", "1", "50%"]);
    assert.match($("[data-answer-status=wrong]").text(), new RegExp(`${copy.correctAnswer}: 20`));
    assert.match($("[data-answer-status=unanswered]").text(), new RegExp(copy.unanswered));
    assert.ok($("[data-answer-status=wrong]").attr("aria-label")?.includes(copy.wrong));
    assert.match($("[data-answer-status=wrong]").attr("class") ?? "", /border-rose-600/);
    assert.equal($("input[readonly]").length, 4);
    assert.equal($("section").filter((_, el) => $(el).attr("aria-label") === copy.title).length, 1);
  });
}

test("teacher marking uses the same corrections without duplicating the existing summary", () => {
  const $ = load(renderToStaticMarkup(<View worksheet={sheet("vertical")} answersByTaskId={answers} readOnly showAutoCheck showSummary={false} />));
  assert.equal($("[data-answer-status=wrong]").length, 1);
  assert.equal($("section[aria-label='Autokorrekt']").length, 0);
});

test("missing operands and fallback IDs use the canonical correction", () => {
  const worksheet = sheet("vertical");
  worksheet.tasks = [{ id: "", operation: "multiplication", left: 3, right: 4, answer: 4, unknownPosition: "right", expression: "3 × □ = 12", prompt: "3 × □ = 12" }];
  const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ "task-1": "5" }} readOnly showAutoCheck />));
  assert.equal($("[data-answer-status=wrong]").length, 1);
  assert.match($.text(), /Riktig svar: 4/);
});
