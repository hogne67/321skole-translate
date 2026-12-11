import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSession, quizDisplayAction, quizSecondsLeft, type SessionView } from "./quizDisplay";

const base = normalizeSession({ session: { id: "screen-fixture", status: "active", phase: "answer", currentIndex: 0, questions: [{ question: "First?", options: ["A", "B"], correctIndex: 0 }, { question: "Second?", options: ["A", "B"], correctIndex: 1 }], phaseStartedAt: 10000, answerSeconds: 30, revealSeconds: 20, resultsSeconds: 10, nextSeconds: 5 } }, "Participant")!;
test("manual teacher can advance from every displayed phase without skipping the answer", () => {
  assert.equal(quizDisplayAction(base), "showAnswer");
  assert.equal(quizDisplayAction({ ...base, phase: "reveal", showAnswer: true }), "showResults");
  assert.equal(quizDisplayAction({ ...base, phase: "results", showAnswer: true }), "countdown");
  assert.equal(quizDisplayAction({ ...base, phase: "next" }), "next");
  assert.equal(quizDisplayAction({ ...base, phase: "results", currentIndex: 1 }), "finish");
});
test("countdown advances from the clock even when no new session response arrives", () => {
  assert.equal(quizSecondsLeft(base, 10000), 30);
  assert.equal(quizSecondsLeft(base, 16500), 24);
  assert.equal(quizSecondsLeft(base, 90000), 0);
  assert.equal(quizSecondsLeft({ ...base, phase: "reveal" }, 15000), 15);
  assert.equal(quizSecondsLeft({ ...base, phase: "results" }, 15000), 5);
  assert.equal(quizSecondsLeft({ ...base, phase: "next" }, 12000), 3);
  assert.equal(quizSecondsLeft({ ...base, status: "finished" }, 15000), null);
});
test("public session data without an answer key does not invent a correct answer", () => {
  const publicView = normalizeSession({ session: { questions: [{ question: "Pick one", options: ["One", "Two"] }] } }, "Participant") as SessionView;
  assert.equal(publicView.questions[0].correctIndex, undefined);
  assert.equal(publicView.questions[0].explanation, "");
});

test("missing timings use the new defaults without replacing saved teacher choices", () => {
  const fresh = normalizeSession({ session: {} }, "Participant")!;
  assert.deepEqual([fresh.answerSeconds, fresh.revealSeconds, fresh.resultsSeconds, fresh.nextSeconds], [30, 10, 10, 5]);
  const saved = normalizeSession({ session: { answerSeconds: 60, revealSeconds: 20, resultsSeconds: 30, nextSeconds: 10 } }, "Participant")!;
  assert.deepEqual([saved.answerSeconds, saved.revealSeconds, saved.resultsSeconds, saved.nextSeconds], [60, 20, 30, 10]);
});
