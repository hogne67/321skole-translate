import type { Guide } from "./guide";
import { localizedTask, stopTasks, taskLabel, type StopTask } from "./tasks";
import type { PrintableTour, PrintedTask } from "./tourBook";

type Detail = { language: string; text: string };
export type TeacherTask = PrintedTask & {
  hint?: Detail;
  solution?: Detail;
  correct?: string;
  status?: "open" | "missing" | "unmarked";
};

function answer(question: PrintedTask, task: StopTask | undefined, original: string): TeacherTask {
  if (!task) return { ...question, status: "missing" };
  const content = localizedTask(task, question.language, original);
  const detail = (field: "hint" | "solution"): Detail | undefined => {
    if (content[field]) return { language: content.language, text: content[field] };
    const source = task[field].trim();
    return source ? { language: original, text: source } : undefined;
  };

  const result: TeacherTask = { ...question, hint: detail("hint"), solution: detail("solution") };
  if (task.kind === "choice") {
    const i = task.correct;
    if (i !== undefined && question.options[i]) {
      result.correct = String.fromCharCode(65 + i) + ". " + question.options[i];
    } else {
      result.status = "unmarked";
    }
  } else if (!result.solution) {
    result.status = task.kind === "calculate" || task.kind === "riddle" ? "missing" : "open";
  }
  return result;
}

// Only the teacher view calls this. Keep the student print model free of answers.
export function teacherSheet(guide: Guide, tour: PrintableTour, observation: string) {
  const sources = new Map(guide.stops.map(stop => [stop.id, stop]));
  return tour.stops.map(({ id, number, title, tasks }) => {
    const stop = sources.get(id);
    // A skipped draft task leaves a gap in the letters on the student's sheet.
    const originals = new Map((stop ? stopTasks(stop) : []).map((task, i) => [taskLabel(number, i), task]));
    const questions: TeacherTask[] = tasks?.length
      ? tasks.map(q => answer(q, originals.get(q.label), guide.language))
      : [{
        label: taskLabel(number, 0), language: tour.language.split("-")[0], text: observation,
        kind: "observe", response: "both", options: [], status: "open",
      }];
    return { id, number, title, questions };
  });
}
