import type { GuideStop } from "./guide";
import { completeTask, localizedTask, stopTasks, type StopTask } from "./tasks";

// An ID is unique only within one stop. Use the same key across languages and views.
export type GuideAnswers = ReadonlyMap<string, string>;
export const answerKey = (stopId: string, taskId: string) => JSON.stringify([stopId, taskId]);

export function updateAnswer(previous: GuideAnswers, key: string, value: string): GuideAnswers {
  const next = new Map(previous);
  if (value === "") next.delete(key);
  else next.set(key, value);
  return next;
}

export function answerKind(task: StopTask) {
  if (task.kind === "choice") return "choice";
  if (task.response === "check") return "check";
  if (["lines", "grid", "both"].includes(task.response)) return "text";
  return null;
}

export function stopAnswerCounts(stop: GuideStop, language: string, original: string, answers: GuideAnswers) {
  let total = 0;
  let answered = 0;
  for (const task of stopTasks(stop)) {
    if (!answerKind(task) || !completeTask(localizedTask(task, language, original))) continue;
    total++;
    if (answers.get(answerKey(stop.id, task.id))?.trim()) answered++;
  }
  return { total, answered };
}
