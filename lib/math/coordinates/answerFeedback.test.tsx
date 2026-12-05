import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { coordinatesExpected, gradeCoordinatesWorksheet, type CoordinatesAnswer, type CoordinatesTask, type CoordinatesWorksheet } from "./worksheet";
import { coordinatesToSvg } from "./grid";
import { getMeasurementCopy } from "../measurement/worksheet";

const require = createRequire(import.meta.url);
require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/coordinates/CoordinatesWorksheetView").default as typeof import("@/components/generators/math/coordinates/CoordinatesWorksheetView").default;
const answerFor = (task: CoordinatesTask): CoordinatesAnswer => ({ points: coordinatesExpected(task).map(p => ({ x: String(p.x), y: String(p.y) })) });

for (const language of ["nb", "en", "pt"] as const) for (const showSupport of [false, true]) for (const quadrants of ["all", "positive"] as const) {
  const points = quadrants === "all" ? [{ x: -2, y: 2 }, { x: 0, y: 0 }, { x: 2, y: 2 }] : [{ x: 2, y: 4 }, { x: 4, y: 0 }, { x: 6, y: 4 }];
  const tasks: CoordinatesTask[] = [
    { id: "read", type: "read_points", points }, { id: "place", type: "place_points", points }, { id: "figure", type: "draw_figure", points },
    quadrants === "all" ? { id: "reflectx", type: "reflect", axis: "x", points } : { id: "reflectx", type: "place_points", points },
    quadrants === "all" ? { id: "reflecty", type: "reflect", axis: "y", points } : { id: "reflecty", type: "draw_figure", points },
    { id: "blank", type: "read_points", points },
  ];
  const worksheet: CoordinatesWorksheet = { version: 1, kind: "coordinates", language, title: "Coordinates", instructions: "Solve",
    settings: { taskType: "mixed", quadrants, extent: quadrants === "all" ? 5 : 10, step: quadrants === "all" ? 1 : 2, pointCount: 3, reflectionAxis: "mixed", taskCount: 6, showSupport }, tasks, showAnswerKey: true };
  const answers = Object.fromEntries(tasks.slice(0, 5).map(task => [task.id, answerFor(task)]));
  answers.read.points[0].x = String(points[0].x).replace("-", "−");
  answers.read.points[1].y = "-0,00";
  answers.place.points[0].y = String(points[0].y - worksheet.settings.step);
  answers.place.points[1].x = "";
  answers.figure = { points: points.map(() => ({ x: "99", y: "99" })) };
  answers.reflectx.points[0].y = String(coordinatesExpected(tasks[3])[0].y + worksheet.settings.step);

  test(`coordinate feedback separates axes and preserves point positions (${language}/${quadrants}/support=${showSupport})`, () => {
    const before = structuredClone({ worksheet, answers });
    const grade = gradeCoordinatesWorksheet(worksheet, answers);
    assert.deepEqual([grade.correctAuto, grade.partialAuto, grade.wrongAuto, grade.unansweredAuto, grade.percentAuto], [2, 2, 1, 1, 58]);
    for (const role of ["student", "teacher"]) {
      const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={role === "student"} />));
      const items = $(".coordinates-task");
      assert.deepEqual(items.toArray().map(el => $(el).attr("data-answer-status")), ["correct", "partial", "wrong", "partial", "correct", "unanswered"]);
      assert.equal($("input:not([readonly]), button, .length-key").length, 0);
      assert.equal(items.eq(0).find("input").eq(3).attr("value"), "-0,00");
      assert.equal(items.eq(0).find(".coordinates-expected-point").length, 0);
      assert.deepEqual(items.eq(1).find("[data-coordinate-status]").toArray().map(el => $(el).attr("data-coordinate-status")), ["correct", "wrong", "unanswered", "correct", "correct", "correct"]);
      assert.equal(items.eq(1).find('input[aria-invalid="true"]').length, 1);
      assert.ok(items.eq(1).find(".length-result").text().includes("67%"));
      assert.equal(items.eq(1).find('.coordinates-answer-point[data-point-status="wrong"]').length, 1);
      const actual = coordinatesToSvg({ x: points[0].x, y: points[0].y - worksheet.settings.step }, worksheet.settings);
      assert.equal(items.eq(1).find('.coordinates-answer-point[data-point-index="0"] circle').attr("cy"), String(actual.y));
      assert.equal(items.eq(1).find(".coordinates-expected-point").length, 2);
      const expected = coordinatesToSvg(points[0], worksheet.settings);
      assert.equal(items.eq(1).find('.coordinates-expected-point[data-point-index="0"] circle').attr("cy"), String(expected.y));
      assert.equal(items.eq(2).find(".coordinates-answer-point").length, 0);
      assert.equal(items.eq(2).find(".coordinates-expected-point").length, 3);
      assert.equal(items.eq(2).find("input").first().attr("value"), "99");
      assert.ok(items.eq(3).find(".length-result").text().includes("83%"));
      if (quadrants === "all") {
        assert.equal(items.eq(3).find('.coordinates-answer-edge[data-edge-status="wrong"]').length, 2);
        assert.equal(items.eq(3).find('.coordinates-answer-edge[data-edge-status="correct"]').length, 1);
        assert.equal(items.eq(4).find(".coordinates-reflection-axis").length, 1);
        assert.ok(items.eq(3).find(".coordinates-expected-point title").text().includes("A′"));
      }
      assert.equal(items.eq(5).find('[data-coordinate-status="unanswered"]').length, 6);
      $("input, [role='group']").each((_, el) => {
        const described = $(el).attr("aria-describedby");
        assert.ok(described);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === described).length, 1);
      });
      assert.equal($(".length-summary").length, role === "student" ? 1 : 0);
      if (role === "student") {
        assert.equal($(".length-summary").attr("aria-label"), getMeasurementCopy(language).autoSummaryTitle);
        assert.equal($(".length-summary").attr("tabindex"), "-1");
        assert.deepEqual($(".length-summary-cards strong").toArray().map(el => $(el).text()), ["2", "2", "1", "1", "58%"]);
      }
    }
    assert.deepEqual({ worksheet, answers }, before);
  });
  test(`coordinate draft and paper hide feedback and student plotting (${language}/${quadrants}/support=${showSupport})`, () => {
    for (const printMode of [false, true]) {
      const $ = load(renderToStaticMarkup(<View worksheet={{ ...worksheet, showAnswerKey: false }} answersByTaskId={answers} showAutoCheck={printMode} printMode={printMode} />));
      assert.equal($("[data-answer-status], [data-coordinate-status], [data-point-status], [data-edge-status], [aria-invalid], .coordinates-expected-point, .length-result, .length-summary, .length-key").length, 0);
      assert.equal($(".coordinates-task").length, 6);
      if (printMode) assert.equal($("input, button, .coordinates-answer-point, .coordinates-answer-edge").length, 0);
    }
  });
}

test("fixed points on the reflection axis retain their source labels and are correct at zero", () => {
  const worksheet: CoordinatesWorksheet = { version: 1, kind: "coordinates", language: "nb", title: "Reflect", instructions: "Solve",
    settings: { taskType: "reflect", quadrants: "all", extent: 5, step: 1, pointCount: 1, reflectionAxis: "x", taskCount: 1, showSupport: true },
    tasks: [{ id: "axis", type: "reflect", axis: "x", points: [{ x: 2, y: 0 }] }], showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<View worksheet={worksheet} answersByTaskId={{ axis: { points: [{ x: "2.0", y: "−0" }] } }} readOnly showAutoCheck />));
  assert.equal($(".coordinates-task").attr("data-answer-status"), "correct");
  assert.equal($(".coordinates-source-point text").text(), "A");
  assert.equal($(".coordinates-answer-point text").text(), "A′");
  assert.equal($(".coordinates-expected-point").length, 0);
});

test("multiple coordinate worksheets have unique feedback descriptions", () => {
  const worksheet: CoordinatesWorksheet = { version: 1, kind: "coordinates", language: "en", title: "Plot", instructions: "Solve",
    settings: { taskType: "place_points", quadrants: "all", extent: 5, step: 1, pointCount: 1, reflectionAxis: "x", taskCount: 1, showSupport: false },
    tasks: [{ id: "point", type: "place_points", points: [{ x: 1, y: 2 }] }], showAnswerKey: false };
  const $ = load(renderToStaticMarkup(<><View worksheet={worksheet} showAutoCheck /><View worksheet={worksheet} showAutoCheck /></>));
  const ids = $("[id]").toArray().map(el => $(el).attr("id"));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal($(".coordinates-expected-point").length, 2);
});
