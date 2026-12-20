import test from "node:test";
import assert from "node:assert/strict";
import { emptyGuide, emptyStop, moveGuideStop, type Guide } from "./guide";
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
