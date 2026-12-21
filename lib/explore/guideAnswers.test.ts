import assert from "node:assert/strict";
import test from "node:test";
import { emptyStop } from "./guide";
import { answerKey, answerKind, finishNotice, stopAnswerCounts, updateAnswer } from "./guideAnswers";
import { blankTaskText, type StopTask } from "./tasks";

const riddle: StopTask = {
  ...blankTaskText(), id: "legacy", kind: "riddle", response: "lines", prompt: "Hvem er jeg?",
};

test("visits and puzzle clues finish independently, including with QR only", () => {
  const waiting = { progress: { ready: false }, dismissed: null, solved: false };
  assert.equal(finishNotice(false, waiting), null);
  assert.equal(finishNotice(true, waiting), "visited");
  assert.equal(finishNotice(true, { ...waiting, progress: null }), "visited");
  assert.equal(finishNotice(true, { ...waiting, dismissed: "visited" }), null);
  const ready = { ...waiting, progress: { ready: true } };
  assert.equal(finishNotice(false, ready), "ready");
  assert.equal(finishNotice(true, { ...ready, dismissed: "visited" }), "ready");
  assert.equal(finishNotice(true, { ...ready, dismissed: "ready" }), null);
  assert.equal(finishNotice(true, { ...ready, solved: true }), null);
});

test("answers belong to a stop and task, even for old clues and repeated task IDs", () => {
  const first = { ...emptyStop("one"), clue: "Hvem er jeg?" };
  const second = { ...emptyStop("two"), tasks: [riddle] };
  const answers = updateAnswer(new Map(), answerKey(first.id, "legacy"), "En båt");
  assert.deepEqual(stopAnswerCounts(first, "nb", "nb", answers), { answered: 1, total: 1 });
  assert.deepEqual(stopAnswerCounts(second, "nb", "nb", answers), { answered: 0, total: 1 });
  const both = updateAnswer(answers, answerKey(second.id, riddle.id), "Et skip");
  const cleared = updateAnswer(both, answerKey(first.id, "legacy"), "");
  assert.equal(cleared.size, 1);
  assert.equal(cleared.get(answerKey(second.id, riddle.id)), "Et skip");
  assert.equal(answers.get(answerKey(first.id, "legacy")), "En båt");
});

test("count a first option and checked actions across language changes, but not blank or paper-only tasks", () => {
  const tasks: StopTask[] = [
    { ...riddle, id: "a", kind: "choice", response: "none", prompt: "Velg", options: ["Båt", "Bil"],
      translations: { en: { ...blankTaskText(), prompt: "Choose", options: ["Boat", "Car"] } } },
    { ...riddle, id: "b", kind: "action", response: "check" },
    { ...riddle, id: "c", kind: "calculate", response: "grid" },
    { ...riddle, id: "d", kind: "draw", response: "drawing" },
    { ...riddle, id: "e", kind: "discuss", response: "none" },
    { ...riddle, id: "f", prompt: "" },
  ];
  const stop = { ...emptyStop("one"), tasks };
  const first = updateAnswer(new Map(), answerKey(stop.id, "a"), "0");
  const checked = updateAnswer(first, answerKey(stop.id, "b"), "done");
  const answers = updateAnswer(checked, answerKey(stop.id, "c"), "  ");
  for (const language of ["nb", "en"]) {
    assert.deepEqual(stopAnswerCounts(stop, language, "nb", answers), { answered: 2, total: 3 });
  }
  assert.equal(answerKind(riddle), "text");
  assert.equal(answerKind({ ...riddle, response: "both" }), "text");
  assert.deepEqual(tasks.map(answerKind), ["choice", "check", "text", null, null, "text"]);
});
