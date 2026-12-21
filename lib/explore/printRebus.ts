import type { Guide } from "./guide";
import type { Rebus } from "./rebus";
import { rebusIssue, rebusSymbols } from "./rebusGame";
import { stopTasks, taskLabel } from "./tasks";
import { isRebusSheet, type PrintableTour } from "./tourBook";

type PrintedStop = PrintableTour["stops"][number];
export type RebusPage = {
  kind: Rebus["kind"];
  stops: (Pick<PrintedStop, "id" | "title"> & { label: string; check: boolean })[];
};

type RebusPrintState =
  | { state: "incomplete" }
  | { state: "missing"; stops: { id: string; number: number }[] }
  | { state: "ready"; page: RebusPage };

// Keep symbols, solutions and the ending out of the pupil's page, even for a shuffled puzzle.
export function printRebus(guide: Guide, tour: PrintableTour): RebusPrintState | null {
  const puzzle = guide.rebus;
  if (!puzzle) return null;
  if (rebusIssue(guide)) return { state: "incomplete" };

  const missing = [];
  const stops: RebusPage["stops"] = [];
  for (const [index, stop] of guide.stops.entries()) {
    const clue = puzzle.clues.find(item => item.stopId === stop.id);
    if (!clue) continue;
    const printed = tour.stops.find(item => item.id === stop.id);
    if (!printed) {
      missing.push({ id: stop.id, number: index + 1 });
      continue;
    }
    // Skipped drafts still occupy their original task letter in the booklet.
    const tasks = stopTasks(stop);
    const taskIndex = tasks.findIndex(task => task.id === clue.taskId);
    const task = tasks[taskIndex];
    const label = taskLabel(printed.number, taskIndex);
    // Readers can also solve the puzzle via QR when the book omits printed tasks.
    const checksPrintedTasks = !isRebusSheet(tour.format) && !(tour.format === "book" && !printed.tasks);
    if (!task || (checksPrintedTasks && !printed.tasks?.some(item => item.label === label))) {
      return { state: "incomplete" };
    }
    stops.push({ id: stop.id, title: printed.title, label, check: task.response === "check" && task.kind !== "choice" });
  }
  if (missing.length) return { state: "missing", stops: missing };
  return { state: "ready", page: { kind: puzzle.kind, stops } };
}

export function teacherRebusKey(puzzle: Rebus, page: RebusPage) {
  return {
    solution: rebusSymbols(puzzle.solution).join(""),
    clues: page.stops.map(({ id, label, check }) => {
      const clue = puzzle.clues.find(item => item.stopId === id)!;
      return { label, symbol: rebusSymbols(clue.symbol)[0], when: check ? "checked" as const : clue.when };
    }),
  };
}
