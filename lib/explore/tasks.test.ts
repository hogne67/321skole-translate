import assert from "node:assert/strict";
import test from "node:test";
import { decodeGuide, emptyGuide, encodeGuide } from "./guide";
import { readTour } from "./cloudTours";
import { readRoomGuide } from "./room";
import { updatePostTranslation } from "./localization";
import { blankTaskText, DEFAULT_RESPONSE, localizedTask, stopTasks, TASK_TYPES, withTasks, type StopTask } from "./tasks";
import { posterGroups, tourBook } from "./tourBook";

function choice(): StopTask {
  return {
    ...blankTaskText(), id: "q1", kind: "choice", response: "none", prompt: "Velg en form.",
    hint: "Tenk på vinduet", solution: "Skjult", options: ["Rund", "Firkantet"], correct: 0,
  };
}

test("a legacy clue and its translated answer survive adding, reordering, saving and reopening tasks", () => {
  const old = emptyGuide("nb");
  old.title = "Tur";
  Object.assign(old.stops[0], { title: "Avisgutten", clue: "Hvem er jeg?", answer: "Avisgutten" });
  const guide = updatePostTranslation(old, "start", "en", { clue: "Who am I?", answer: "The paperboy" });
  const prior = guide.stops[0];
  const tasks = [choice(), ...stopTasks(prior)];
  guide.stops[0] = withTasks(prior, tasks);
  assert.equal(prior.clue, "Hvem er jeg?");
  assert.equal(guide.stops[0].translations?.en.answer, "");
  const fromCloud = readTour(new TextEncoder().encode(JSON.stringify({ guide, languages: ["en"] }))).guide;
  for (const reopened of [fromCloud, decodeGuide(encodeGuide(guide)), readRoomGuide(guide, true)]) {
    const list = stopTasks(reopened.stops[0]);
    assert.deepEqual(list.map(t => t.id), ["q1", "legacy"]);
    assert.equal(list[0].correct, 0);
    assert.equal(list[1].solution, "Avisgutten");
    assert.equal(localizedTask(list[1], "en", "nb").solution, "The paperboy");
    assert.deepEqual(stopTasks(withTasks(reopened.stops[0], [])), []);
  }
});

test("eight task kinds keep their response forms. Paper never contains keys, hints or solutions", () => {
  const guide = emptyGuide("nb");
  guide.stops[0].tasks = TASK_TYPES.map(kind => kind === "choice" ? choice() : {
    id: kind, kind, response: DEFAULT_RESPONSE[kind], ...blankTaskText(), prompt: "Se etter noe.", solution: "Skjult",
  });
  const reopened = decodeGuide(encodeGuide(guide));
  const book = tourBook(reopened, "nb");
  assert.equal(book.stops[0].tasks, undefined);
  for (const format of ["book", "workbook", "poster"] as const) {
    const paper = tourBook(reopened, "nb", { format, includeText: true, includeTasks: true });
    const tasks = paper.stops[0].tasks!;
    assert.deepEqual(tasks.map(t => t.label), ["1A", "1B", "1C", "1D", "1E", "1F", "1G", "1H"]);
    assert.deepEqual(tasks.map(t => t.response), ["both", "lines", "drawing", "none", "grid", "none", "lines", "check"]);
    assert.deepEqual(tasks[5].options, ["Rund", "Firkantet"]);
    assert.doesNotMatch(JSON.stringify(paper), /Skjult|solution|correct|hint|vinduet/);
    const sheets = posterGroups(tasks.slice(1));
    assert.deepEqual(sheets.flat(), tasks.slice(1));
    assert.ok(sheets.every(group => group.length <= 3));
    assert.equal(sheets[0][0].label, "1B");
  }
});

test("an incomplete translated choice falls back as a unit, keeping the correct option", () => {
  const task = choice();
  task.translations = { en: { ...blankTaskText(), prompt: "Which shape?", options: ["Round", ""] } };
  const fallback = localizedTask(task, "en", "nb");
  assert.equal(fallback.language, "nb");
  assert.equal(fallback.prompt, task.prompt);
  task.translations.en.options[1] = "Square";
  assert.equal(localizedTask(task, "en", "nb").options[task.correct!], "Round");
});

test("incomplete tasks can be saved privately but not attached as finished guides", () => {
  const guide = emptyGuide("nb");
  guide.title = "Tur";
  guide.stops[0].title = "Post";
  guide.stops[0].tasks = [{ ...choice(), options: ["A", " "] }];
  assert.equal(decodeGuide(encodeGuide(guide)).stops[0].tasks?.length, 1);
  assert.throws(() => readRoomGuide(guide, true), /guide_incomplete/);
  assert.equal(tourBook(guide, "nb", { format: "workbook", includeText: false }).incompleteTasks, true);
});

test("reject invalid task shapes, ambiguous legacy fields and unsupported choices", () => {
  const guide = emptyGuide("nb");
  const t = choice();
  for (const tasks of [{}, [t, t], [{ ...t, kind: "other" }], [{ ...t, correct: 2 }], [{ ...t, correct: 0.5 }],
    [{ ...t, options: ["one"] }], [{ ...t, response: "unknown" }], [{ ...t, options: ["A", "B".repeat(101)] }],
    [{ ...t, translations: { en: blankTaskText(2) } }], [{ ...t, prompt: "A".repeat(601) }]]) {
    assert.throws(() => decodeGuide(JSON.stringify({ ...guide, stops: [{ ...guide.stops[0], tasks }] })));
  }
  Object.assign(guide.stops[0], { tasks: [t], clue: "old clue" });
  assert.throws(() => encodeGuide(guide), /Conflicting/);
});
