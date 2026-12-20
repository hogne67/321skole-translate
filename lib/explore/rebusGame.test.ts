import test from "node:test";
import assert from "node:assert/strict";
import { emptyGuide, emptyStop, moveGuideStop, type Guide } from "./guide";
import { answerKey, updateAnswer } from "./guideAnswers";
import type { Rebus } from "./rebus";
import { canRequireCorrect, eligibleRebusTasks, matchesRebus, rebusIssue, rebusProgress, reconcileRebus } from "./rebusGame";
import { blankTaskText, type StopTask } from "./tasks";

function game(): Guide & { rebus: Rebus } {
  const text = { ...blankTaskText(), id: "task", prompt: "Finn sporet." };
  const tasks: StopTask[] = [
    { ...text, kind: "choice", response: "none", options: ["Årer", "Seil"], correct: 0 },
    { ...text, kind: "riddle", response: "lines", solution: "Blå båt",
      translations: { en: { ...blankTaskText(), prompt: "Guess", solution: "Blue boat" } } },
    { ...text, kind: "action", response: "check" },
  ];
  const stops = tasks.map((task, i) => ({ ...emptyStop("s" + i), tasks: [task] }));
  return {
    ...emptyGuide("nb"), stops,
    rebus: {
      kind: "word", solution: "BÅT", text: "Du fant båten!",
      clues: stops.map((stop, i) => ({ stopId: stop.id, taskId: "task", symbol: "TÅB"[i], when: i === 2 ? "answered" : "correct" })),
    },
  };
}

const keys = [0, 1, 2].map(i => answerKey("s" + i, "task"));

test("out-of-order answers, same task IDs, edits and moving stops never swap or duplicate clues", () => {
  const guide = game();
  const partial = new Map([[keys[2], "done"], [keys[0], "1"], [keys[1], "BLÅ   ba\u030at "]]);
  const progress = rebusProgress(guide, partial)!;
  assert.equal(progress.count, 2);
  assert.equal(progress.ready, false);
  assert.deepEqual([...progress.clues.values()].map(c => c.symbol), ["", "Å", "B"]);
  const corrected = updateAnswer(partial, keys[0], "0");
  const moved = moveGuideStop(guide, "s2", 0);
  const finished = rebusProgress(moved, corrected)!;
  assert.equal(finished.ready, true);
  assert.deepEqual([...finished.clues.values()].map(c => c.symbol), ["B", "T", "Å"]);
  assert.equal(rebusProgress(guide, updateAnswer(corrected, keys[2], ""))?.ready, false);
  assert.equal(rebusProgress(guide, updateAnswer(corrected, keys[1], "Blue boat"))?.ready, true);
  assert.equal(rebusProgress(guide, updateAnswer(corrected, keys[1], "blue"))?.ready, false);
  assert.equal(matchesRebus(guide.rebus, "  b a\u030at  "), true);
  assert.equal(matchesRebus(guide.rebus, "BAT"), false);
  assert.equal(matchesRebus(guide.rebus, "TÅB"), false);
});

test("codes preserve leading zeroes and repeated digits, a blank free response gives no clue", () => {
  const guide = game();
  guide.rebus.kind = "code";
  guide.rebus.solution = "007";
  guide.rebus.clues.forEach((clue, i) => { clue.symbol = "070"[i]; clue.when = "answered"; });
  assert.equal(rebusIssue(guide), null);
  const answers = new Map([[keys[0], "1"], [keys[1], " "], [keys[2], "done"]]);
  assert.equal(rebusProgress(guide, answers)?.count, 2);
  assert.equal(rebusProgress(guide, updateAnswer(answers, keys[1], "Eget svar"))?.ready, true);
  assert.equal(matchesRebus(guide.rebus, "007"), true);
  assert.equal(matchesRebus(guide.rebus, "7"), false);
  guide.rebus.clues[1].symbol = "0";
  assert.equal(rebusIssue(guide), "symbols");
  guide.rebus.solution = "O07";
  assert.equal(rebusIssue(guide), "solution");
});

test("a translated question that requires an exact answer must have a translated key", () => {
  const guide = game();
  const en = guide.stops[1].tasks![0].translations!.en;
  en.solution = " ";
  assert.equal(rebusIssue(guide), "tasks");
  guide.rebus.clues[1].when = "answered";
  assert.equal(rebusIssue(guide), null);
  guide.rebus.clues[1].when = "correct";
  en.prompt = "";
  assert.equal(rebusIssue(guide), null);
});

test("only playable tasks can earn clues and only gradable tasks can require a correct answer", () => {
  const guide = game();
  const task = guide.stops[0].tasks![0];
  assert.equal(canRequireCorrect(task), true);
  delete task.correct;
  assert.equal(rebusIssue(guide), "tasks");
  assert.equal(rebusProgress(guide, new Map()), null);
  guide.rebus.clues[0].when = "answered";
  assert.equal(rebusIssue(guide), null);
  assert.equal(canRequireCorrect(guide.stops[2].tasks![0]), false);
  guide.stops[1].tasks![0].response = "drawing";
  assert.equal(eligibleRebusTasks(guide.stops[1]).length, 0);
  assert.equal(rebusIssue(guide), "tasks");
  assert.equal(reconcileRebus(guide), guide);
  guide.stops[1].tasks = [];
  const updated = reconcileRebus(guide);
  assert.deepEqual(updated.rebus?.clues.map(c => c.stopId), ["s0", "s2"]);
  assert.equal(rebusIssue(updated), "symbols");
  assert.equal(reconcileRebus({ ...updated, stops: updated.stops.slice(1) }).rebus?.clues.length, 1);
  assert.equal(rebusProgress(emptyGuide("nb"), new Map()), null);
});
