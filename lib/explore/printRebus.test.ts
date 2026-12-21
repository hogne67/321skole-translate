import test from "node:test";
import assert from "node:assert/strict";
import { emptyGuide, emptyStop, moveGuideStop, type Guide } from "./guide";
import { updatePostTranslation } from "./localization";
import { printRebus, teacherRebusKey } from "./printRebus";
import type { Rebus } from "./rebus";
import { blankTaskText, type StopTask } from "./tasks";
import { tourBook } from "./tourBook";

function puzzle(): Guide & { rebus: Rebus } {
  const task: StopTask = { ...blankTaskText(), id: "q", kind: "write", response: "lines",
    prompt: "Hva ser du?", solution: "Skjult svar", hint: "Hemmelig tips" };
  return {
    ...emptyGuide("nb"),
    stops: [
      { ...emptyStop("a"), tasks: [{ ...task, id: "draft", prompt: "" }, task] },
      emptyStop("extra"),
      { ...emptyStop("b"), tasks: [{ ...task, kind: "action", response: "check" }] },
      { ...emptyStop("c"), clue: "Gåte", answer: "Skjult svar" },
    ],
    rebus: {
      kind: "word", solution: "b å t", text: "Hemmelig slutt", image: "Skjult bilde",
      clues: [
        { stopId: "c", taskId: "legacy", symbol: "b", when: "correct" },
        { stopId: "b", taskId: "q", symbol: "a\u030a", when: "answered" },
        { stopId: "a", taskId: "q", symbol: "T", when: "answered" },
      ],
    },
  };
}

function book(guide: Guide, ids?: string[]) {
  return tourBook(guide, "nb", { format: "workbook", includeText: false, selectedStopIds: ids && new Set(ids) });
}

test("pupil collection page uses original task references and carries no key, hints or ending", () => {
  const guide = puzzle();
  const tour = book(guide, ["a", "b", "c"]);
  const result = printRebus(guide, tour);
  assert.ok(result?.state === "ready");
  assert.deepEqual(result.page.stops.map(stop => stop.label), ["1B", "3A", "4A"]);
  assert.doesNotMatch(JSON.stringify([tour, result]), /solution|symbol|Skjult|Hemmelig|b å t/);
  assert.deepEqual(teacherRebusKey(guide.rebus, result.page), {
    solution: "BÅT",
    clues: [
      { label: "1B", symbol: "T", when: "answered" },
      { label: "3A", symbol: "Å", when: "checked" },
      { label: "4A", symbol: "B", when: "correct" },
    ],
  });
});

test("teacher key preserves leading zeros, repeats and stop order after moving a stop", () => {
  const guide = puzzle();
  guide.rebus.kind = "code";
  guide.rebus.solution = "007";
  guide.rebus.clues.forEach((clue, index) => { clue.symbol = "070"[index]; });
  const moved = moveGuideStop(guide, "b", 0);
  const print = tourBook(moved, "nb", { format: "teacher", includeText: false });
  const result = printRebus(moved, print);
  assert.ok(result?.state === "ready");
  assert.equal(result.page.kind, "code");
  const key = teacherRebusKey(guide.rebus, result.page);
  assert.equal(key.solution, "007");
  assert.deepEqual(key.clues.map(item => [item.label, item.symbol]), [["1A", "7"], ["2B", "0"], ["4A", "0"]]);
});

test("partial selection reports just the missing clue stops", () => {
  const guide = puzzle();
  assert.deepEqual(printRebus(guide, book(guide, ["b"])), {
    state: "missing", stops: [{ id: "a", number: 1 }, { id: "c", number: 4 }],
  });
});

test("book answer boxes follow clues, even when readers use QR instead of printed questions", () => {
  const guide = puzzle();
  for (const includeTasks of [true, false]) {
    const tour = tourBook(guide, "nb", { format: "book", includeText: true, includeTasks });
    const result = printRebus(guide, tour);
    assert.ok(result?.state === "ready");
    assert.equal(result.page.kind, "word");
    assert.deepEqual(result.page.stops.map(s => s.label), ["1B", "3A", "4A"]);
    assert.doesNotMatch(JSON.stringify([tour, result]), /solution|symbol|Skjult|Hemmelig|b å t/);
    if (includeTasks) {
      tour.stops[0].tasks = [];
      assert.equal(printRebus(guide, tour)?.state, "incomplete");
    }
  }
  guide.rebus.solution = "BIL";
  assert.equal(printRebus(guide, tourBook(guide, "nb"))?.state, "incomplete");
  assert.equal(printRebus(emptyGuide("nb"), tourBook(emptyGuide("nb"), "nb")), null);
});

test("selected workbook stops keep the original numbers and IDs needed by their QR codes", () => {
  const guide = puzzle();
  const selected = book(guide, ["c", "extra"]);
  assert.deepEqual(selected.stops.map(s => [s.id, s.number]), [["extra", 2], ["c", 4]]);
  assert.equal(printRebus(guide, selected)?.state, "missing");
});

test("the standalone page includes every clue in route order without changing a QR card selection", () => {
  const guide = puzzle();
  const selectedStopIds = new Set(["b"]);
  const options = { selectedStopIds, includeText: true, includeTasks: true };
  guide.description = "Introduction";
  guide.stops[0].text = "Narration";
  guide.stops[0].image = "Private image";
  guide.stops[1].title = "Unrelated stop";
  const sheet = tourBook(guide, "nb", { format: "collection", ...options });
  const result = printRebus(guide, sheet);
  assert.ok(result?.state === "ready");
  assert.deepEqual(result.page.stops.map(stop => stop.label), ["1B", "3A", "4A"]);
  assert.deepEqual(sheet.stops.map(stop => stop.number), [1, 3, 4]);
  assert.equal(sheet.incompleteTasks, false);
  assert.doesNotMatch(JSON.stringify([sheet, result]), /solution|symbol|Skjult|Hemmelig|b å t|Gåte|Hva ser du|Introduction|Narration|Private image|Unrelated stop/);
  const cards = tourBook(guide, "nb", { format: "cards", ...options });
  assert.deepEqual(cards.stops.map(stop => stop.number), [3]);
});

test("standalone page keeps translated titles and original references even with no stops selected", () => {
  const guide = updatePostTranslation(puzzle(), "a", "en", { title: "The lighthouse" });
  const sheet = tourBook(guide, "en", { format: "collection", includeText: false, selectedStopIds: new Set() });
  const result = printRebus(guide, sheet);
  assert.ok(result?.state === "ready");
  assert.deepEqual(result.page.stops[0].title, { text: "The lighthouse", language: "en" });
  assert.equal(result.page.stops[0].label, "1B");
  assert.equal(result.page.stops.length, 3);
});

test("a separate solution keeps all clues and the translated title without carrying questions, keys or photos", () => {
  const guide = puzzle();
  guide.translations = { en: { title: "The old boat", description: "Introduction" } };
  guide.coverImage = "Cover";
  guide.stops[0].title = "Fyrtårnet";
  guide.stops[0].text = "Narration";
  guide.stops[0].image = "Photo";
  const selectedStopIds = new Set(["extra"]);
  const sheet = tourBook(guide, "en", { format: "solution", includeText: true, includeTasks: true, selectedStopIds });
  const result = printRebus(guide, sheet);
  assert.ok(result?.state === "ready");
  assert.deepEqual(sheet.title, { text: "The old boat", language: "en" });
  assert.equal(sheet.usesOriginal, false);
  assert.deepEqual(result.page.stops.map(stop => stop.label), ["1B", "3A", "4A"]);
  assert.deepEqual([...selectedStopIds], ["extra"]);
  assert.doesNotMatch(JSON.stringify([sheet, result]), /Skjult|Hemmelig|b å t|Gåte|Hva ser du|Introduction|Narration|Cover|Photo|Fyrtårnet/);
  assert.equal(teacherRebusKey(guide.rebus, result.page).solution, "BÅT");
});

test("standalone sheets need a complete puzzle and do not depend on the card selection", () => {
  for (const format of ["collection", "solution"] as const) {
    const standalone = (guide: Guide) => printRebus(guide, tourBook(guide, "nb", {
      format, includeText: false, selectedStopIds: new Set(),
    }));
    assert.equal(standalone(emptyGuide("nb")), null);
    const guide = puzzle();
    assert.equal(standalone(guide)?.state, "ready");
    guide.rebus.clues = [];
    assert.equal(standalone(guide)?.state, "incomplete");
  }
});

test("no collection page for a normal tour, invalid draft or skipped clue task", () => {
  const normal = emptyGuide("nb");
  assert.equal(printRebus(normal, book(normal)), null);
  const guide = puzzle();
  const tour = book(guide);
  tour.stops[0].tasks = [];
  assert.equal(printRebus(guide, tour)?.state, "incomplete");
  guide.rebus.solution = "BIL";
  assert.equal(printRebus(guide, book(guide))?.state, "incomplete");
  guide.rebus.solution = "BÅT";
  guide.rebus.clues[0].taskId = "deleted";
  assert.equal(printRebus(guide, book(guide))?.state, "incomplete");
});
