import type { GuideStop } from "./guide";
import { stopTasks } from "./tasks";

export const MAX_REBUS_TEXT = 2000;
// Storage limits in UTF-16 units allow spacing in the solution and combining marks in a clue.
export const MAX_REBUS_SOLUTION = 80;
export const MAX_REBUS_SYMBOL = 12;

export type RebusClue = {
  stopId: string;
  taskId: string;
  symbol: string;
  when: "answered" | "correct";
};

export type Rebus = {
  kind: "word" | "code";
  solution: string;
  clues: RebusClue[];
  text: string;
  image?: string;
};

function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid rebus");
  return value as Record<string, unknown>;
}

function field(value: unknown, max: number) {
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid rebus field");
  return value;
}

// Drafts may be incomplete. Only teacher-authored fields belong in a saved guide.
export function readRebus(value: unknown, stops: GuideStop[], readImage: (value: unknown) => string): Rebus {
  const raw = record(value);
  if ((raw.kind !== "word" && raw.kind !== "code")
    || !Array.isArray(raw.clues) || raw.clues.length > stops.length) throw new Error("Invalid rebus");
  const seen = new Set<string>();
  const clues = raw.clues.map((item): RebusClue => {
    const clue = record(item);
    const stop = stops.find(candidate => candidate.id === clue.stopId);
    const taskId = field(clue.taskId, 64);
    if (!stop || seen.has(stop.id) || !/^[a-z0-9-]*$/i.test(taskId)
      || (clue.when !== "answered" && clue.when !== "correct")) throw new Error("Invalid rebus clue");
    seen.add(stop.id);
    return {
      stopId: stop.id,
      // A deleted task must not award its old clue if a new task later gets the same ID.
      taskId: stopTasks(stop).some(task => task.id === taskId) ? taskId : "",
      symbol: field(clue.symbol, MAX_REBUS_SYMBOL),
      when: clue.when,
    };
  });
  const image = raw.image === undefined ? "" : readImage(raw.image);
  return {
    kind: raw.kind, solution: field(raw.solution, MAX_REBUS_SOLUTION), clues,
    text: field(raw.text, MAX_REBUS_TEXT), ...(image ? { image } : {}),
  };
}
