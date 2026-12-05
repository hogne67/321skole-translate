import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { gradeStatisticsWorksheet, statisticsObservations, type StatisticsTask, type StatisticsWorksheet } from "./worksheet";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/statistics/StatisticsWorksheetView").default as typeof import("@/components/generators/math/statistics/StatisticsWorksheetView").default;
const data = { theme: "books" as const, values: [0, 1, 2, 3], frequencies: [0, 2, 1, 0] };
const tasks: StatisticsTask[] = [
  { id: "zero", type: "read_chart", dataset: data, chart: "bar", metric: "frequency", targetValue: 0 },
  { id: "total", type: "read_chart", dataset: data, chart: "line", metric: "total", targetValue: 0 },
  { id: "mean", type: "central_tendency", dataset: data, metric: "mean" },
  { id: "median", type: "central_tendency", dataset: data, metric: "median" },
  { id: "bar", type: "draw_chart", dataset: data, chart: "bar" },
  { id: "line", type: "draw_chart", dataset: data, chart: "line" },
  ...["table", "wrong", "blank"].map((id): StatisticsTask => ({ id, type: "frequency_table", dataset: data, observations: statisticsObservations(data) })),
];
const answers = { zero: "0", total: "9", mean: "8/6", bar: { frequencies: ["0", "9", "", "0"] },
  line: { frequencies: ["", "2", "1", "9"] }, table: { frequencies: ["0", "2", "9", ""] },
  wrong: { frequencies: ["9", "9", "9", "9"] }, blank: { frequencies: ["", " ", "", ""] } };
const statuses = ["correct", "wrong", "correct", "unanswered", "partial", "partial", "partial", "wrong", "unanswered"];

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) {
  const worksheet: StatisticsWorksheet = { version: 1, kind: "statistics", language, title: "Statistics", instructions: "Solve",
    settings: { taskType: "mixed", chartType: "mixed", difficulty: "easy", taskCount: tasks.length, showSupport }, tasks, showAnswerKey: true };
  test(`statistics feedback preserves zero, equivalent means and partial entries (${language}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradeStatisticsWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [2, 3, 2, 2, 39]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".statistics-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), statuses);
      assert.equal($("input:not([readonly]), button.statistics-plot-button, .length-key").length, 0);
      assert.equal(items.eq(0).find("input").attr("value"), "0");
      assert.equal(items.eq(2).find("input").attr("value"), "8/6");
      assert.deepEqual(items.eq(4).find("[data-entry-status]").toArray().map(el => $(el).attr("data-entry-status")), ["correct", "wrong", "unanswered", "correct"]);
      assert.deepEqual(items.eq(4).find("input").toArray().map(el => $(el).attr("value")), ["0", "9", "", "0"]);
      assert.equal(items.eq(4).find('input[aria-invalid="true"]').length, 1);
      assert.ok(items.eq(4).find(".length-result").text().includes("50%"));
      assert.ok(items.eq(4).find('[data-entry-status="wrong"]').text().includes("2"));
      assert.ok(items.eq(4).find('[data-entry-status="unanswered"]').text().includes("1"));
      assert.equal(items.eq(4).find('.statistics-data-mark[data-mark-status="correct"]').length, 2);
      // Out-of-range 9 stays in the answer field; it is not drawn outside the grid.
      assert.equal(items.eq(4).find('.statistics-data-mark[data-mark-status="wrong"]').length, 0);
      assert.equal(items.eq(4).find(".statistics-expected-mark").length, 2);
      assert.ok(items.eq(4).find(".statistics-expected-mark title").text().includes(getMeasurementCopy(language).correctAnswer + ": 2"));
      assert.equal(items.eq(5).find('.statistics-data-line[data-mark-status="correct"]').length, 1);
      assert.equal(items.eq(5).find(".statistics-expected-mark").length, 2);
      assert.equal(items.eq(8).find('[data-entry-status="unanswered"]').length, 4);
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["2", "3", "2", "2", "39%"]);
      }
      $("input, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`statistics draft and paper do not expose feedback (${language}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-entry-status], [data-mark-status], [aria-invalid], .statistics-expected-mark, .statistics-entry-feedback, .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".statistics-task").length, tasks.length);
      if (printMode) {
        assert.equal($("input, button").length, 0);
        assert.equal($("[data-task-type='draw_chart'] .statistics-data-mark").length, 0);
      }
    }
  });
}

test("wrong plotted values remain visible in red, correct positions are separate, and line errors cover both endpoints", () => {
  const worksheet: StatisticsWorksheet = { version: 1, kind: "statistics", language: "nb", title: "Chart", instructions: "Solve",
    settings: { taskType: "draw_chart", chartType: "mixed", difficulty: "easy", taskCount: 2, showSupport: false }, tasks: tasks.slice(4, 6), showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ bar: { frequencies: ["1", "2", "1", "0"] }, line: { frequencies: ["0", "1", "1", "0"] } }} readOnly showAutoCheck />));
  const items = $(".statistics-task");
  assert.equal(items.eq(0).find('.statistics-data-mark[data-mark-status="wrong"] rect').attr("y"), "107");
  assert.equal(items.eq(0).find('.statistics-expected-mark[data-value="0"]').length, 1);
  assert.equal(items.eq(1).find('.statistics-data-line[data-mark-status="wrong"]').length, 2);
  assert.equal(items.eq(1).find('.statistics-data-line[data-mark-status="correct"]').length, 1);
  assert.ok(items.eq(0).find(".length-result").text().includes("75%"));
});

test("multiple statistics views have unique feedback and input labels", () => {
  const worksheet: StatisticsWorksheet = { version: 1, kind: "statistics", language: "nb", title: "Chart", instructions: "Solve",
    settings: { taskType: "mixed", chartType: "mixed", difficulty: "easy", taskCount: tasks.length, showSupport: false }, tasks, showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} answersByTaskId={answers} showAutoCheck /><View worksheet={worksheet} answersByTaskId={answers} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
  $("input[id]").each((_, el) => assert.equal($("label").filter((_, label) => $(label).attr("for") === $(el).attr("id")).length, 1));
});
