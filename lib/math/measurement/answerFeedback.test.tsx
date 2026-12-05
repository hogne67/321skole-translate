import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { formatMeasurement, getMeasurementCopy, gradeMeasurementWorksheet, type MeasurementTask, type MeasurementWorksheet } from "./worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/length/LengthWorksheetView").default as typeof import("@/components/generators/math/length/LengthWorksheetView").default;
const examples: Record<"length" | "mass" | "volume", MeasurementTask[]> = {
  length: [
    { id: "a", type: "unit_conversion", quantity: "75", fromUnit: "cm", toUnit: "m", answer: "0.75" },
    { id: "b", type: "unit_conversion", quantity: "2", fromUnit: "m", toUnit: "cm", answer: "200" },
    { id: "c", type: "length_conversion", quantity: "1", fromUnit: "mil", toUnit: "km", answer: "10" },
  ],
  mass: [
    { id: "a", type: "unit_conversion", quantity: "750", fromUnit: "g", toUnit: "kg", answer: "0.75" },
    { id: "b", type: "unit_conversion", quantity: "2", fromUnit: "kg", toUnit: "g", answer: "2000" },
    { id: "c", type: "unit_conversion", quantity: "1", fromUnit: "t", toUnit: "kg", answer: "1000" },
  ],
  volume: [
    { id: "a", type: "unit_conversion", quantity: "75", fromUnit: "cl", toUnit: "l", answer: "0.75" },
    { id: "b", type: "unit_conversion", quantity: "2", fromUnit: "l", toUnit: "ml", answer: "2000" },
    { id: "c", type: "unit_conversion", quantity: "1", fromUnit: "dl", toUnit: "cl", answer: "10" },
  ],
};

for (const language of ["nb", "en", "pt"] as const) {
  for (const category of ["length", "mass", "volume"] as const) {
    const tasks = examples[category];
    const worksheet: MeasurementWorksheet = {
      version: 1, kind: "measurement", language, title: "Units", instructions: "Convert", showAnswerKey: false,
      settings: { category, units: Array.from(new Set(tasks.flatMap(task => [task.fromUnit, task.toUnit]))), minimum: 0, maximum: 1000, allowDecimals: true, taskCount: 3 }, tasks,
    };
    const answers = { a: "0,75", b: "20" };
    const copy = getMeasurementCopy(language);

    test(`unit feedback agrees for student and teacher (${language}/${category})`, () => {
      const before = structuredClone({ worksheet, answers });
      for (const showSummary of [true, false]) {
        const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={showSummary} />));
        const items = $("[data-answer-status]");
        assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), ["correct", "wrong", "unanswered"]);
        assert.equal(items.eq(1).find("input").attr("aria-invalid"), "true");
        assert.equal(items.eq(0).find("input").attr("aria-invalid"), undefined);
        assert.equal(items.eq(1).find("input").val(), "20");
        assert.ok(items.eq(1).text().includes(formatMeasurement(tasks[1].answer, language) + " " + tasks[1].toUnit));
        assert.ok(items.eq(2).text().includes(copy.correctAnswer));
        assert.ok(items.eq(2).text().includes(formatMeasurement(tasks[2].answer, language) + " " + tasks[2].toUnit));
        $("input").each((_, el) => {
          assert.equal($(el).attr("readonly"), "readonly");
          assert.ok($(el).attr("aria-label")?.includes(tasks[$("input").index(el)].toUnit));
          assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1);
        });
        assert.equal($(".length-summary").length, showSummary ? 1 : 0);
        if (showSummary) {
          assert.equal($(".length-summary").attr("tabindex"), "-1");
          assert.equal($(".length-summary").attr("aria-label"), copy.autoSummaryTitle);
          assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["1", "1", "1", "33%"]);
        }
      }
      assert.equal(gradeMeasurementWorksheet(worksheet, answers).percentAuto, 33);
      assert.deepEqual({ worksheet, answers }, before);
    });

    test(`draft and paper keep corrections hidden (${language}/${category})`, () => {
      for (const printMode of [false, true]) {
        const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck={printMode} printMode={printMode} />));
        assert.equal($("[data-answer-status], [aria-invalid], .length-result, .length-summary, .length-key").length, 0);
        assert.equal($(".length-task").length, 3);
        if (printMode) assert.equal($(".length-answer-space").length, 3);
      }
    });
  }
}

test("decimal dots, number values and zero follow the existing correction", () => {
  const tasks: MeasurementTask[] = [examples.length[0], { ...examples.length[0], id: "zero", quantity: "0", answer: "0" }];
  const worksheet: MeasurementWorksheet = { version: 1, kind: "length", title: "Length", language: "nb", instructions: "Convert", showAnswerKey: false, settings: { units: ["m", "cm"], allowDecimals: true, taskCount: 2, minimum: 0, maximum: 100 }, tasks };
  for (const a of ["0.75", 0.75]) {
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ a, zero: 0 }} showAutoCheck />));
    assert.deepEqual($("[data-answer-status]").toArray().map(el => $(el).attr("data-answer-status")), ["correct", "correct"]);
    assert.equal($("input").last().val(), "0");
  }
});
