import assert from "node:assert/strict";
import test from "node:test";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import Practice from "@/components/generators/math/geometry/GeometryWorksheetPracticeView";
import TeacherView from "@/components/teacher/submissions/GeometrySubmissionView";
import Summary from "@/components/generators/math/geometry/GeometryAutoCheckSummary";
import { gradeGeometryWorksheet } from "./autoCheck";
import type { MathWorksheet } from "./types";
import type { GeometryAnswersByTaskId } from "./submissionTypes";
import nb from "@/messages/nb/math/mathGeometry.json";
import en from "@/messages/en/math/mathGeometry.json";
import pt from "@/messages/pt/math/mathGeometry.json";

for (const [language, messages] of Object.entries({ nb, en, pt })) {
  const translate = createTranslator({ locale: language, messages, namespace: "mathGeometry" });
  const t = (key: string, values?: Record<string, unknown>) => translate(key as never, values as never);
  const name = language === "nb" ? "kvadrat" : language === "en" ? "square" : "quadrado";
  const worksheet: MathWorksheet = {
    title: "Geometry", instructions: "Test", language: language as MathWorksheet["language"],
    topic: "all", level: "grade_5_7", difficulty: "easy", showFormulas: false,
    showAnswerKey: false, selectedShapes: ["square"],
    tasks: ["shape_name", "perimeter", "area", "all_in_one"].map((type, i) => ({
      id: String(i + 1), type: type as MathWorksheet["tasks"][number]["type"],
      prompt: "Solve", figure: { kind: "square", sideCm: 6 }, answer: "36 cm²",
      expected: { shapeName: name, perimeterValue: 24, areaValue: 36 },
    })),
  };
  const answers: GeometryAnswersByTaskId = {
    "1": { taskId: "1", shapeName: name },
    "2": { taskId: "2", perimeterValue: 25 },
    "4": { taskId: "4", shapeName: name, perimeterValue: 25 },
  };
  const auto = gradeGeometryWorksheet(worksheet, answers);
  const render = (showInlineFeedback: boolean) => load(renderToStaticMarkup(
    <Practice worksheet={worksheet} t={t} tBrand={(key) => key}
      answersByTaskId={answers} auto={auto} showInlineFeedback={showInlineFeedback} readOnly />
  ));

  test(`draft and teacher preview reveal no corrections without the feedback flag (${language})`, () => {
    const $ = render(false);
    assert.equal($("[data-answer-status], [aria-invalid], [aria-describedby]").length, 0);
    assert.equal($("input").length, 6);
    assert.equal($("input").eq(1).val(), "25");
  });

  for (const role of ["student", "teacher"]) {
    test(`submitted geometry separates correct, wrong, partial and unanswered for ${role} (${language})`, () => {
      const before = structuredClone({ worksheet, answers, auto });
      const $ = role === "student" ? render(true) : load(renderToStaticMarkup(
        <TeacherView worksheet={worksheet} answersMap={answers} auto={auto} tGeometry={t} tBrand={(key) => key} />
      ));
      const tasks = $("article[data-answer-status]");
      assert.deepEqual(tasks.toArray().map((el) => $(el).attr("data-answer-status")), ["correct", "wrong", "unanswered", "partial"]);
      assert.ok(tasks.eq(1).hasClass("bg-red-50/50"));
      assert.ok(tasks.eq(3).hasClass("bg-amber-50/50"));
      assert.ok(tasks.eq(1).text().includes(t("wrong")));
      assert.ok(tasks.eq(1).text().includes("24 cm"));
      assert.equal(tasks.eq(1).find("input").val(), "25");
      const mixed = tasks.eq(3).find("input");
      assert.equal(mixed.eq(0).attr("aria-invalid"), undefined);
      assert.ok(mixed.eq(0).hasClass("bg-emerald-50"));
      assert.equal(mixed.eq(1).attr("aria-invalid"), "true");
      assert.equal(mixed.eq(2).attr("aria-invalid"), undefined);
      assert.ok(tasks.eq(3).text().includes(t("unanswered")));
      assert.ok(tasks.eq(3).text().includes("36 cm²"));
      const ids = $("[id]").toArray().map((el) => $(el).attr("id"));
      assert.equal(new Set(ids).size, ids.length);
      $("input").each((_, el) => {
        const id = $(el).attr("aria-describedby");
        assert.ok(id);
        assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1);
        assert.ok($(el).attr("aria-label"));
        assert.equal($(el).attr("disabled"), "disabled");
      });
      assert.deepEqual({ worksheet, answers, auto }, before);
    });
  }

  test(`large geometry summary is a labelled focus target and preserves partial credit (${language})`, () => {
    const $ = load(renderToStaticMarkup(<Summary auto={auto} t={t} />));
    assert.equal($("section").attr("tabindex"), "-1");
    assert.equal($("section").attr("aria-label"), t("autoSummaryTitle"));
    assert.equal($(".text-3xl").length, 6);
    assert.ok($("section").text().includes(t("autoSummaryText", { total: 4, correct: 1, partial: 1, wrong: 1, unanswered: 1 })));
    assert.equal(auto.byTaskId["4"].score, 1 / 3);
  });
}
