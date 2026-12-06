import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { ANGLES_LEVELS, ANGLES_MODES, DEFAULT_ANGLES_SETTINGS, angleTotal, anglesAnswerText, classifyAngle, generateAnglesWorksheet, gradeAnglesTask, gradeAnglesWorksheet, normalizeAnglesSettings, parseAngle, readAnglesAnswer, sanitizeAnglesWorksheet, type AnglesTask, type AnglesWorksheet } from "./worksheet";
import { anglesFullPageCounts, anglesPrintPages } from "./printLayout";
import { getAssignmentDerivedState } from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/assignmentDerivedState";
import { hasAssignmentSnapshotContent } from "@/lib/submissions/readers";
import { mathEditorHref } from "../editor";
import { POST } from "@/app/api/generate-angles-worksheet/route";
const require = createRequire(import.meta.url); require.extensions[".css"] = () => {};
const View = require("../../../components/generators/math/angles/AnglesWorksheetView").default as typeof import("@/components/generators/math/angles/AnglesWorksheetView").default;
const Diagram = require("../../../components/generators/math/angles/AngleDiagram").default as typeof import("@/components/generators/math/angles/AngleDiagram").default;
function seeded(seed: number) { return () => { seed = Math.imul(seed, 1664525) + 1013904223 | 0; return (seed >>> 0) / 4294967296; }; }
const base: AnglesTask = { id: "read", type: "read", angle: 75, rotation: 0, clockwise: false, relation: null, given: [] };

test("all modes, levels and languages generate valid exact worksheets and grade correct answers", () => {
  for (const taskType of ANGLES_MODES) for (const level of ANGLES_LEVELS) for (const language of ["nb", "en", "pt"]) {
    const worksheet = generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskType, level, taskCount: 60 }, language, true, seeded(173));
    assert.deepEqual(sanitizeAnglesWorksheet(JSON.parse(JSON.stringify(worksheet))), worksheet, `${taskType}/${level}/${language}`);
    const answers = Object.fromEntries(worksheet.tasks.map(t => [t.id, { value: t.type === "classify" ? classifyAngle(t.angle) : String(t.angle), working: "" }]));
    assert.equal(gradeAnglesWorksheet(worksheet, answers).percentAuto, 100);
    assert.equal(gradeAnglesWorksheet(worksheet, {}).unansweredAuto, 60);
    if (taskType === "mixed") assert.equal(new Set(worksheet.tasks.map(t => t.type)).size, 4);
    for (const task of worksheet.tasks) if (task.relation) assert.equal(task.angle + task.given.reduce((a, b) => a + b, 0), angleTotal(task.relation));
    if (taskType === "classify" && level === "advanced") assert.equal(new Set(worksheet.tasks.map(t => classifyAngle(t.angle))).size, 6);
  }
  for (const random of [() => 0, () => 1]) assert.ok(sanitizeAnglesWorksheet(generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskType: "mixed", level: "advanced", taskCount: 60 }, "nb", false, random)));
});

test("angle boundaries, degree notation and drawing tolerance are explicit", () => {
  assert.deepEqual([1, 89, 90, 91, 179, 180, 181, 359, 360].map(classifyAngle), ["acute", "acute", "right", "obtuse", "obtuse", "straight", "reflex", "reflex", "full"]);
  assert.equal(parseAngle(" 75 ° "), 75);
  for (const value of ["361", "-1", "1/3", "1e2", "NaN", "45.5", "", "<script>"]) assert.equal(parseAngle(value), null);
  assert.equal(gradeAnglesTask(base, "75°").points, 1);
  assert.equal(gradeAnglesTask(base, "74").points, 0);
  const draw = { ...base, type: "draw" as const };
  for (const value of ["73", "75", "77"]) assert.equal(gradeAnglesTask(draw, { value }).points, 1);
  for (const value of ["72", "78", "-285", "435"]) assert.equal(gradeAnglesTask(draw, { value }).points, 0);
  assert.equal(gradeAnglesTask(base, {}).isAnswered, false);
  assert.equal(gradeAnglesTask(base, { working: "Bare forklaring" }).isAnswered, true);
  const draft = { value: "7", working: "Syntetisk utregning" }; assert.deepEqual(readAnglesAnswer(JSON.parse(JSON.stringify(draft))), draft);
  assert.deepEqual(readAnglesAnswer({ value: {}, working: [] }), { value: "", working: "" });
});

test("malformed tasks, duplicate ids, impossible sums and invalid settings are rejected", () => {
  const sheet = generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskCount: 2 }, "nb", false, seeded(44));
  for (const change of [{ taskCount: 0 }, { taskCount: 61 }, { taskType: "unknown" }, { level: "unknown" }, { showSupport: "true" }, { taskCount: NaN }]) assert.throws(() => normalizeAnglesSettings({ ...DEFAULT_ANGLES_SETTINGS, ...change }));
  for (const patch of [{ angle: 180 }, { rotation: Infinity }, { angle: 1.5 }, { relation: "triangle" }, { given: [45] }, { type: "unknown" }]) { const bad = structuredClone(sheet); Object.assign(bad.tasks[0], patch); assert.equal(sanitizeAnglesWorksheet(bad), null); }
  const duplicate = structuredClone(sheet); duplicate.tasks[1].id = duplicate.tasks[0].id; assert.equal(sanitizeAnglesWorksheet(duplicate), null);
  const badSum = generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskType: "missing", taskCount: 1 }); badSum.tasks[0].angle++; assert.equal(sanitizeAnglesWorksheet(badSum), null);
});

for (const language of ["nb", "en", "pt"]) test(`student and teacher see identical feedback; paper hides answers (${language})`, () => {
  const tasks: AnglesTask[] = [base, { ...base, id: "draw", type: "draw", angle: 45 }, { ...base, id: "classify", type: "classify", angle: 270 }, { ...base, id: "missing", type: "missing", relation: "triangle", given: [30, 60], angle: 90 }];
  const sheet: AnglesWorksheet = { ...generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskType: "mixed", taskCount: 4 }, language), tasks };
  const answers = { read: { value: "75" }, draw: { value: "47", working: "Forklaring" }, classify: { value: "obtuse" } };
  const before = structuredClone({ sheet, answers });
  for (const showSummary of [true, false]) {
    const $ = load(renderToStaticMarkup(<View worksheet={sheet} answersByTaskId={answers} readOnly showAutoCheck showSummary={showSummary} />));
    assert.deepEqual($("[data-answer-status]").toArray().map(el => $(el).attr("data-answer-status")), ["correct", "correct", "wrong", "unanswered"]);
    assert.equal($("input:not([readonly]):not([disabled]),textarea:not([readonly]),select:not([disabled]),button:not([disabled])").length, 0);
    assert.equal($("select[aria-invalid=true]").length, 1);
    assert.equal($(".angles-task").eq(2).find(".length-result").text().includes(anglesAnswerText(tasks[2], language)), true);
    assert.equal($(".length-summary").length, showSummary ? 1 : 0);
    assert.equal($(".angles-task").eq(1).find('line[data-ray="answer"]').length, 1);
    $("input,select").each((_, el) => { assert.ok($(el).attr("aria-label")); const id = $(el).attr("aria-describedby"); assert.ok(id); assert.equal($("[id]").filter((_, node) => $(node).attr("id") === id).length, 1); });
  }
  const paper = load(renderToStaticMarkup(<View worksheet={{ ...sheet, showAnswerKey: true }} answersByTaskId={answers} showAutoCheck printMode />));
  assert.equal(paper("input,select,textarea,button,[data-answer-status],.length-result,.length-summary").length, 0);
  assert.equal(paper('.angles-task[data-task-type="draw"] line[data-ray="answer"]').length, 0);
  assert.equal(paper(".angles-key").length, 1);
  assert.equal(paper('.angles-key line[data-ray="answer"]').length, 1);
  assert.deepEqual({ sheet, answers }, before);
});

test("the protractor and movable ray share the same rotated, clockwise geometry", () => {
  for (const rotation of [0, 90, 180, 270]) for (const clockwise of [false, true]) {
    const $ = load(renderToStaticMarkup(<Diagram task={{ ...base, rotation, clockwise }} language="nb" protractor />));
    const ray = $('line[data-ray="answer"]'), radians = (rotation + (clockwise ? -75 : 75)) * Math.PI / 180;
    assert.ok(Math.abs(Number(ray.attr("x2")) - (140 + Math.cos(radians) * 103)) < .01);
    assert.ok(Math.abs(Number(ray.attr("y2")) - (120 - Math.sin(radians) * 103)) < .01);
    $("line,text").each((_, el) => { for (const name of ["x", "y", "x1", "x2", "y1", "y2"]) { const value = $(el).attr(name); if (value !== undefined) assert.match(value, /^-?\d+(?:\.\d{1,2})?$/); } });
    assert.equal($(".angles-protractor line").length, 181);
    assert.equal($(".angles-protractor text").length, 13);
  }
});

test("full-sheet counts, saved editor and Space type recognition preserve canonical tasks", () => {
  assert.deepEqual(anglesFullPageCounts("read"), [6, 14, 22, 30, 38, 46, 54]);
  assert.deepEqual(anglesFullPageCounts("classify"), [12, 26, 40, 54]);
  for (const taskType of ["read", "classify"] as const) for (const count of anglesFullPageCounts(taskType)) {
    const worksheet = generateAnglesWorksheet({ ...DEFAULT_ANGLES_SETTINGS, taskType, taskCount: count }, "nb", true, seeded(21));
    const pages = anglesPrintPages(worksheet.tasks, taskType); assert.deepEqual(pages.flatMap(p => p.tasks), worksheet.tasks);
    const $ = load(renderToStaticMarkup(<View worksheet={worksheet} printMode />)); assert.equal($(".length-page").length, pages.length);
    assert.deepEqual($(".length-number").toArray().map(el => Number($(el).text())), Array.from({ length: count }, (_, i) => i + 1));
  }
  const sheet = generateAnglesWorksheet(DEFAULT_ANGLES_SETTINGS);
  const derived = getAssignmentDerivedState({ mathWorksheet: sheet }, { contentType: "angles_worksheet" });
  assert.equal(derived.isAnglesAssignment, true); assert.deepEqual(derived.anglesWorksheet, sheet); assert.equal(derived.isGeometryAssignment, false);
  assert.equal(hasAssignmentSnapshotContent({ mathWorksheet: sheet }), true);
  assert.equal(mathEditorHref("nb", "saved", "angles"), "/nb/producer/math/angles?edit=saved");
});

test("generation API returns canonical worksheets and rejects bad settings", async () => {
  for (const settings of [{ ...DEFAULT_ANGLES_SETTINGS, taskCount: 6 }, { ...DEFAULT_ANGLES_SETTINGS, taskType: "missing", level: "advanced" }]) {
    const r = await POST(new Request("http://local/api/generate-angles-worksheet", { method: "POST", body: JSON.stringify({ settings, language: "nb", showAnswerKey: false }) }));
    assert.equal(r.status, 200); assert.ok(sanitizeAnglesWorksheet((await r.json()).worksheet));
  }
  const invalid = await POST(new Request("http://local", { method: "POST", body: JSON.stringify({ settings: { taskType: "bad" } }) })); assert.equal(invalid.status, 400);
});
