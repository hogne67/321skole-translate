import assert from "node:assert/strict";
import test from "node:test";
import { emptyGuide, emptyStop } from "./guide";
import { updatePostTranslation } from "./localization";
import { blankTaskText, type StopTask } from "./tasks";
import { teacherSheet } from "./teacherSheet";
import { tourBook } from "./tourBook";

const observation = "Hva legger du merke til her?";
const format = { format: "teacher", includeText: false } as const;

function choice(): StopTask {
  return {
    ...blankTaskText(), id: "choice", kind: "choice", response: "none",
    prompt: "Hvilken farge?", options: ["Rød", "Gul"], correct: 0,
    hint: "Se på taket", solution: "Bygningen har rødt tak.",
  };
}

test("the answer key follows selected stop IDs and original labels, without changing the pupil print model", () => {
  const guide = emptyGuide("nb");
  guide.stops = [
    { ...emptyStop("b"), clue: "Hvor?", answer: "Ikke valgt" },
    { ...emptyStop("a"), tasks: [{ ...choice(), id: "draft", prompt: "", solution: "Uferdig" }, choice()] },
    { ...emptyStop("c"), clue: "Hvem er jeg?", answer: "Avisgutten" },
  ];
  const selectedStopIds = new Set(["c", "a"]);
  const printed = tourBook(guide, "nb", { ...format, selectedStopIds });
  const key = teacherSheet(guide, printed, observation);
  assert.deepEqual(key.map(row => row.id), ["a", "c"]);
  assert.deepEqual(key.flatMap(row => row.questions.map(q => q.label)), ["2B", "3A"]);
  assert.equal(key[0].questions[0].correct, "A. Rød");
  assert.deepEqual(key[1].questions[0].solution, { text: "Avisgutten", language: "nb" });
  assert.doesNotMatch(JSON.stringify(key), /Ikke valgt|Uferdig/);
  for (const type of ["book", "workbook", "poster", "cards", "teacher"] as const) {
    const book = tourBook(guide, "nb", { format: type, selectedStopIds, includeText: true, includeTasks: true });
    assert.doesNotMatch(JSON.stringify(book), /solution|hint|correct|taket|rødt tak|Avisgutten/);
  }
});

test("translated choices retain the right index and missing hints or solutions use the original language", () => {
  const guide = emptyGuide("nb");
  guide.translations = { en: { title: "A walk", description: "" } };
  const english = { ...blankTaskText(), prompt: "Which colour?", options: ["Red", "Yellow"] };
  guide.stops[0].tasks = [
    { ...choice(), translations: { en: { ...english, hint: "Look up!" } } },
    { ...choice(), id: "another", correct: 1, translations: { en: { ...english, solution: "Yellow." } } },
    { ...choice(), id: "unfinished", translations: { en: { ...english, options: ["Red", ""] } } },
  ];
  const [a, b, c] = teacherSheet(guide, tourBook(guide, "en", format), observation)[0].questions;
  assert.equal(a.correct, "A. Red");
  assert.deepEqual(a.hint, { text: "Look up!", language: "en" });
  assert.deepEqual(a.solution, { text: "Bygningen har rødt tak.", language: "nb" });
  assert.equal(b.correct, "B. Yellow");
  assert.deepEqual(b.hint, { text: "Se på taket", language: "nb" });
  assert.deepEqual(b.solution, { text: "Yellow.", language: "en" });
  assert.equal(c.correct, "A. Rød");
  assert.equal(c.language, "nb");
});

test("legacy translations, automatic observation tasks and missing answers are distinct", () => {
  const guide = emptyGuide("nb");
  guide.stops[0] = { ...emptyStop("old"), clue: "Hva er jeg?", answer: "Fyr" };
  guide.stops.push(emptyStop("blank"), {
    ...emptyStop("unanswered"),
    tasks: [
      { ...choice(), correct: undefined, solution: "" },
      { ...blankTaskText(), id: "sum", kind: "calculate", response: "grid", prompt: "2 + 2?" },
      { ...blankTaskText(), id: "draw", kind: "draw", response: "drawing", prompt: "Tegn fyret." },
    ],
  });
  const translated = updatePostTranslation(guide, "old", "en", { clue: "What am I?", answer: "Lighthouse" });
  const [old, blank, unanswered] = teacherSheet(translated, tourBook(translated, "en", format), "What do you notice?");
  assert.deepEqual(old.questions[0].solution, { text: "Lighthouse", language: "en" });
  assert.equal(blank.questions[0].label, "2A");
  assert.equal(blank.questions[0].text, "What do you notice?");
  assert.equal(blank.questions[0].status, "open");
  assert.deepEqual(unanswered.questions.map(q => q.status), ["unmarked", "missing", "open"]);
  assert.ok(unanswered.questions.every(q => !q.correct && !q.solution));
});
