import type { GuideStop } from "./guide";
import { POST_FIELDS } from "./localization";

export const TASK_TYPES = ["observe", "write", "draw", "discuss", "calculate", "choice", "riddle", "action"] as const;
export const RESPONSE_TYPES = ["lines", "drawing", "both", "grid", "check", "none"] as const;
export type TaskType = typeof TASK_TYPES[number];
export type ResponseType = typeof RESPONSE_TYPES[number];
export const DEFAULT_RESPONSE: Record<TaskType, ResponseType> = {
  observe: "both", write: "lines", draw: "drawing", discuss: "none",
  calculate: "grid", choice: "none", riddle: "lines", action: "check",
};
export const MAX_TASKS = 26;
export const MAX_CHOICES = 6;
export const CHOICE_LENGTH = 100;
export const HINT_LENGTH = 240;

export type TaskText = { prompt: string; hint: string; solution: string; options: string[] };
export type StopTask = TaskText & {
  id: string; kind: TaskType; response: ResponseType; correct?: number;
  translations?: Record<string, TaskText>;
};

export function taskLabel(number: number, index: number) {
  return String(number) + String.fromCharCode(65 + index);
}

export function blankTaskText(count = 0): TaskText {
  return { prompt: "", hint: "", solution: "", options: Array<string>(count).fill("") };
}

// Existing guides remain untouched until a teacher actually edits the task list.
export function stopTasks(stop: GuideStop): StopTask[] {
  if (stop.tasks?.length) return stop.tasks;
  const translations = Object.fromEntries(Object.entries(stop.translations ?? {})
    .filter(([, text]) => text.clue || text.answer)
    .map(([code, text]) => [code, { ...blankTaskText(), prompt: text.clue, solution: text.answer }]));
  if (!stop.clue && !stop.answer && !Object.keys(translations).length) return [];
  return [{
    id: "legacy", kind: "riddle", response: "both", ...blankTaskText(),
    prompt: stop.clue, solution: stop.answer, translations,
  }];
}

export function withTasks(stop: GuideStop, tasks: StopTask[]): GuideStop {
  const translations = stop.translations && Object.fromEntries(Object.entries(stop.translations)
    .map(([code, text]) => [code, { ...text, clue: "", answer: "" }]));
  return { ...stop, clue: "", answer: "", translations, tasks: tasks.length ? tasks : undefined };
}

export function completeTask(task: TaskText) {
  return Boolean(task.prompt.trim()) && task.options.every(option => option.trim());
}

// Use one language for the whole question, including its choices.
export function localizedTask(task: StopTask, language: string, original: string) {
  const translated = task.translations?.[language];
  const useTranslation = translated && completeTask(translated);
  const content = useTranslation ? translated : task;
  return {
    prompt: content.prompt.trim(), hint: content.hint.trim(), solution: content.solution.trim(),
    options: content.options.map(item => item.trim()), language: useTranslation ? language : original,
  };
}

function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid task");
  return value as Record<string, unknown>;
}

function field(value: unknown, max: number) {
  if (typeof value !== "string" || value.length > max) throw new Error("Invalid task text");
  return value;
}

function readText(raw: Record<string, unknown>, count: number): TaskText {
  if (!Array.isArray(raw.options) || raw.options.length !== count) throw new Error("Invalid task options");
  return {
    prompt: field(raw.prompt, POST_FIELDS.clue), solution: field(raw.solution, POST_FIELDS.answer),
    hint: field(raw.hint, HINT_LENGTH), options: raw.options.map(item => field(item, CHOICE_LENGTH)),
  };
}

export function readTasks(value: unknown, languages: object): StopTask[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_TASKS) throw new Error("Invalid tasks");
  const ids = new Set<string>();
  return value.map(item => {
    const raw = object(item);
    const id = field(raw.id, 64);
    const kind = TASK_TYPES.find(key => key === raw.kind);
    const response = RESPONSE_TYPES.find(key => key === raw.response);
    if (!kind || !response || !/^[a-z0-9-]+$/i.test(id) || ids.has(id)) throw new Error("Invalid task");
    ids.add(id);
    const count = Array.isArray(raw.options) ? raw.options.length : 0;
    if (kind === "choice" ? count < 2 || count > MAX_CHOICES : count !== 0) throw new Error("Invalid choices");
    const correct = raw.correct;
    if (correct !== undefined && (typeof correct !== "number" || !Number.isInteger(correct)
      || correct < 0 || correct >= count)) throw new Error("Invalid choice index");
    const translations = Object.fromEntries(Object.entries(raw.translations === undefined ? {} : object(raw.translations))
      .map(([code, text]) => {
        if (!Object.hasOwn(languages, code)) throw new Error("Unknown task language");
        return [code, readText(object(text), count)];
      }));
    return {
      id, kind, response, ...readText(raw, count),
      ...(correct === undefined ? {} : { correct }),
      ...(Object.keys(translations).length ? { translations } : {}),
    };
  });
}
