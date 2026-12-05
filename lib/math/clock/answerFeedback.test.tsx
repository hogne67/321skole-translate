import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { clockTaskAnswer, gradeClockWorksheet, type ClockTask, type ClockWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/clock/ClockWorksheetView").default as typeof import("@/components/generators/math/clock/ClockWorksheetView").default;
const tasks: ClockTask[] = [
  ...Array.from({ length: 3 }, (_, i): ClockTask => ({ id: "read" + i, type: "read_analog", timeMinutes: 930 })),
  ...Array.from({ length: 6 }, (_, i): ClockTask => ({ id: "hands" + i, type: "draw_hands", timeMinutes: 930 })),
  ...Array.from({ length: 3 }, (_, i): ClockTask => ({ id: "elapsed" + i, type: "elapsed", startMinutes: 1425, endMinutes: 15 })),
];
const expected = ["correct", "wrong", "unanswered", "correct", "partial", "partial", "partial", "wrong", "unanswered", "correct", "wrong", "unanswered"];
for (const language of ["nb", "en", "pt"] as const) for (const timeFormat of ["12h", "24h"] as const) for (const showSupport of [false, true]) {
  const worksheet: ClockWorksheet = { version: 1, kind: "clock", language, title: "Clock", instructions: "Solve", showAnswerKey: true,
    settings: { taskType: "mixed", minuteStep: 15, timeFormat, taskCount: tasks.length, showSupport, allowMidnight: true, maxDuration: 180 }, tasks };
  const answers = { read0: timeFormat === "12h" ? "3:30" : "15:30", read1: "3:15",
    hands0: { hour: "3", minute: "30" }, hands1: { hour: "3", minute: "15" }, hands2: { hour: "4", minute: "30" },
    hands3: { hour: "", minute: "30" }, hands4: { hour: "4", minute: "15" }, elapsed0: "30", elapsed1: "15" };
  test(`clock feedback separates hands and preserves time grading (${language}/${timeFormat}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".clock-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), expected);
      assert.equal($(".clock-minute-label").length > 0, showSupport);
      assert.equal($(".length-key, select:not([disabled]), input:not([readonly])").length, 0);
      assert.equal(items.eq(4).find('select[data-field-status="correct"]').length, 1);
      assert.equal(items.eq(4).find('select[aria-invalid="true"]').length, 1);
      assert.deepEqual(items.eq(4).find("select option[selected]").toArray().map(el => $(el).attr("value")), ["3", "15"]);
      assert.ok(items.eq(4).find(".length-result").text().includes("50%"));
      assert.equal(items.eq(6).find('select[data-field-status="unanswered"]').length, 1);
      assert.equal(items.eq(6).find('select[data-field-status="correct"]').length, 1);
      assert.equal(items.eq(8).find('[data-hand-status="unanswered"]').length, 2);
      assert.ok(items.eq(8).text().includes(clockTaskAnswer(tasks[8], worksheet.settings, language)));
      assert.ok(items.eq(10).text().includes(clockTaskAnswer(tasks[10], worksheet.settings, language)));
      $("input, select").each((_, el) => assert.equal($("[id]").filter((_, node) => $(node).attr("id") === $(el).attr("aria-describedby")).length, 1));
      const grade = gradeClockWorksheet(worksheet, answers);
      assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [3, 3, 3, 3, 38]);
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["3", "3", "3", "3", "38%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`clock draft and paper hide corrections (${language}/${timeFormat}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-field-status], [aria-invalid], .clock-feedback, .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".clock-task").length, 12);
      if (printMode) {
        assert.equal($("select, input").length, 0);
        $(".clock-task[data-task-type='draw_hands']").each((_, el) => assert.equal($(el).find("[data-hand]").length, 0));
      }
    }
  });
}

test("multiple clock worksheets keep unique input and SVG labels", () => {
  const worksheet: ClockWorksheet = { version: 1, kind: "clock", language: "nb", title: "Clock", instructions: "Solve", showAnswerKey: false,
    settings: { taskType: "read_analog", minuteStep: 15, timeFormat: "12h", taskCount: 1, showSupport: false, allowMidnight: false, maxDuration: 180 }, tasks: [tasks[0]] };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} /><View worksheet={worksheet} /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
  $("input").each((_, el) => assert.equal($("label").filter((_, label) => $(label).attr("for") === $(el).attr("id")).length, 1));
});
