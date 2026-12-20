import { MAX_STOPS, type Guide, type GuideStop } from "./guide";
import { answerKey, answerKind, type GuideAnswers } from "./guideAnswers";
import type { Rebus, RebusClue } from "./rebus";
import { completeTask, stopTasks, type StopTask } from "./tasks";

export function rebusSymbols(value: string) {
  return Array.from(value.normalize("NFC").replace(/\s/gu, "").toUpperCase());
}

export function eligibleRebusTasks(stop: GuideStop) {
  return stopTasks(stop).filter(task => completeTask(task) && answerKind(task));
}

export function canRequireCorrect(task: StopTask) {
  if (task.kind === "choice") return task.correct !== undefined && !!task.options[task.correct]?.trim();
  // Only complete translations are shown in the guide. Each needs its own usable key.
  return answerKind(task) === "text" && Boolean(task.solution.trim())
    && Object.values(task.translations ?? {}).every(text => !completeTask(text) || !!text.solution.trim());
}

// Drafts may be incomplete. A live puzzle needs exactly the right set of symbols,
// including duplicates. The stop order and the order in which children visit are independent.
export function rebusIssue(guide: Guide): "solution" | "tasks" | "symbols" | null {
  const puzzle = guide.rebus;
  if (!puzzle) return null;
  const solution = rebusSymbols(puzzle.solution);
  const valid = puzzle.kind === "code" ? /^[0-9]$/ : /^\p{L}$/u;
  if (!solution.length || solution.length > MAX_STOPS || solution.some(char => !valid.test(char))) return "solution";
  const stops = new Set<string>();
  for (const clue of puzzle.clues) {
    const stop = guide.stops.find(item => item.id === clue.stopId);
    const task = stop && eligibleRebusTasks(stop).find(item => item.id === clue.taskId);
    if (!task || stops.has(clue.stopId) || (clue.when === "correct" && !canRequireCorrect(task))) return "tasks";
    stops.add(clue.stopId);
  }
  const symbols = puzzle.clues.map(clue => rebusSymbols(clue.symbol).join(""));
  if (symbols.some(char => !valid.test(char)) || symbols.sort().join("") !== solution.sort().join("")) return "symbols";
  return null;
}

// Drop references to deleted tasks, but retain the teacher's settings while editing their text.
export function reconcileRebus(guide: Guide): Guide {
  if (!guide.rebus) return guide;
  const clues = guide.rebus.clues.filter(clue => {
    const stop = guide.stops.find(item => item.id === clue.stopId);
    return stop && stopTasks(stop).some(task => task.id === clue.taskId);
  });
  return clues.length === guide.rebus.clues.length ? guide : { ...guide, rebus: { ...guide.rebus, clues } };
}

function normalizeText(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}

function earned(task: StopTask, clue: RebusClue, value: string) {
  if (!value.trim()) return false;
  if (task.kind === "choice") {
    return task.options.some((_, i) => String(i) === value && (clue.when === "answered" || i === task.correct));
  }
  if (answerKind(task) === "check") return value === "done";
  if (clue.when === "answered") return true;
  // A language change must not cancel a clue that was already earned.
  const answer = normalizeText(value);
  return [task, ...Object.values(task.translations ?? {})]
    .some(text => completeTask(text) && normalizeText(text.solution) === answer);
}

export function rebusProgress(guide: Guide, answers: GuideAnswers) {
  const puzzle = guide.rebus;
  if (!puzzle || rebusIssue(guide)) return null;
  const clues = new Map<string, { taskId: string; symbol: string; when: RebusClue["when"] }>();
  let count = 0;
  for (const stop of guide.stops) {
    const clue = puzzle.clues.find(item => item.stopId === stop.id);
    if (!clue) continue;
    const task = stopTasks(stop).find(item => item.id === clue.taskId)!;
    const value = answers.get(answerKey(stop.id, task.id)) ?? "";
    const symbol = earned(task, clue, value) ? rebusSymbols(clue.symbol)[0] : "";
    if (symbol) count++;
    clues.set(stop.id, { taskId: task.id, symbol, when: clue.when });
  }
  return { clues, count, ready: count === clues.size };
}

export function matchesRebus(puzzle: Rebus, guess: string) {
  return rebusSymbols(guess).join("") === rebusSymbols(puzzle.solution).join("");
}
