import { normalizeMathWorksheetLanguage, type MathWorksheetLanguage } from "../taxonomy";
import { FUNCTIONS_MAX_TASK_COUNT, functionsPageCapacity } from "./printLayout";
import { getFunctionsCopy } from "./copy";
export { getFunctionsCopy } from "./copy";
export const FUNCTIONS_TASK_TYPES = ["machine", "table", "graph", "rule"] as const;
export const FUNCTIONS_MODES = [...FUNCTIONS_TASK_TYPES, "mixed"] as const;
export const FUNCTIONS_LEVELS = ["basic", "standard", "advanced"] as const;
export type FunctionsMode = typeof FUNCTIONS_MODES[number];
export type FunctionsLevel = typeof FUNCTIONS_LEVELS[number];
export type FunctionsSettings = { taskType: FunctionsMode; level: FunctionsLevel; taskCount: number; showSupport: boolean };
export type FunctionsTask = { id: string; type: typeof FUNCTIONS_TASK_TYPES[number]; a: number; b: number; xs: number[]; missingInput: boolean; plot: boolean; story: boolean };
export type FunctionsAnswer = { values: string[]; working: string };
export type FunctionsWorksheet = { version: 1; kind: "functions"; language: MathWorksheetLanguage; title: string; instructions: string; settings: FunctionsSettings; tasks: FunctionsTask[]; showAnswerKey: boolean };
export const DEFAULT_FUNCTIONS_SETTINGS: FunctionsSettings = { taskType: "machine", level: "basic", taskCount: functionsPageCapacity("machine").first, showSupport: true };
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const bounded = (n: unknown, min: number, max: number): n is number => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max && Number.isInteger(n * 2);
export const evaluateFunction = (task: Pick<FunctionsTask, "a" | "b">, x: number) => task.a * x + task.b;
export function formatFunctionNumber(n: number, language: string) { return String(Object.is(n, -0) ? 0 : n).replace(".", language === "en" ? "." : ","); }
export function functionRule(task: Pick<FunctionsTask, "a" | "b">, language: string) {
  const a = task.a === 1 ? "x" : task.a === -1 ? "−x" : formatFunctionNumber(task.a, language).replace("-", "−") + "x";
  return "y = " + a + (task.b === 0 ? "" : task.b < 0 ? " − " + formatFunctionNumber(-task.b, language) : " + " + formatFunctionNumber(task.b, language));
}
export function normalizeFunctionsSettings(raw: unknown): FunctionsSettings {
  if (!record(raw)) throw Error("INVALID_SETTINGS");
  const s = { ...DEFAULT_FUNCTIONS_SETTINGS, ...raw };
  if (!FUNCTIONS_MODES.includes(s.taskType) || !FUNCTIONS_LEVELS.includes(s.level) || !Number.isInteger(s.taskCount) || s.taskCount < 1 || s.taskCount > FUNCTIONS_MAX_TASK_COUNT || typeof s.showSupport !== "boolean") throw Error("INVALID_SETTINGS");
  return { taskType: s.taskType, level: s.level, taskCount: s.taskCount, showSupport: s.showSupport };
}
export function readFunctionsAnswer(raw: unknown): FunctionsAnswer {
  return { values: record(raw) && Array.isArray(raw.values) ? raw.values.slice(0, 6).map(v => typeof v === "string" ? v.slice(0, 40) : "") : [], working: record(raw) && typeof raw.working === "string" ? raw.working.slice(0, 2000) : "" };
}
export function parseFunctionNumber(raw: string): number | null {
  const s = raw.trim().replace(/−/g, "-").replace(",", ".");
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && Number.isFinite(Number(s)) ? Number(s) : null;
}
export function functionsExpected(task: FunctionsTask): number[] {
  return task.type === "rule" ? [task.a, task.b] : task.type === "machine" ? [task.missingInput ? task.xs[0] : evaluateFunction(task, task.xs[0])] : task.xs.map(x => evaluateFunction(task, x));
}
export function functionsTaskPrompt(task: FunctionsTask, language: string) {
  const c = getFunctionsCopy(language);
  return task.type === "graph" ? task.plot ? c.plotPrompt : c.readPrompt : task.type === "rule" && task.story ? c.storyPrompt : c[task.type === "machine" ? "machinePrompt" : task.type === "table" ? "tablePrompt" : "rulePrompt"];
}
export function functionsTaskHint(task: FunctionsTask, language: string) {
  const c = getFunctionsCopy(language);
  return task.type === "graph" ? task.plot ? c.graphHint : c.readHint : c[task.type === "machine" ? "machineHint" : task.type === "table" ? "tableHint" : "ruleHint"];
}
export function functionsAnswerText(task: FunctionsTask, language: string) {
  const f = (n: number) => formatFunctionNumber(n, language);
  return task.type === "rule" ? functionRule(task, language) : task.type === "machine" ? f(functionsExpected(task)[0]) : task.xs.map((x, i) => task.type === "graph" && task.plot ? "(" + f(x) + "; " + f(functionsExpected(task)[i]) + ")" : "x = " + f(x) + ": y = " + f(functionsExpected(task)[i])).join(" · ");
}
export function gradeFunctionsTask(task: FunctionsTask, raw: unknown) {
  const answer = readFunctionsAnswer(raw), expected = functionsExpected(task);
  const fields = expected.map((value, i) => { const parsed = parseFunctionNumber(answer.values[i] ?? ""); return { isAnswered: !!answer.values[i]?.trim(), isCorrect: parsed !== null && Math.abs(parsed - value) < 1e-8 }; });
  const points = fields.filter(f => f.isCorrect).length / expected.length, isAnswered = fields.some(f => f.isAnswered) || !!answer.working.trim();
  return { type: "functions" as const, points, isCorrect: points === 1, isPartial: points > 0 && points < 1, isAnswered, fields, studentAnswer: answer, correctAnswer: expected.map(String).join("; ") };
}
export function gradeFunctionsWorksheet(worksheet: FunctionsWorksheet, answers: Record<string, unknown>) {
  const byTask = Object.fromEntries(worksheet.tasks.map(t => [t.id, gradeFunctionsTask(t, answers[t.id])])), entries = Object.values(byTask);
  const correctAuto = entries.filter(e => e.isCorrect).length, partialAuto = entries.filter(e => e.isPartial).length, unansweredAuto = entries.filter(e => !e.isAnswered).length;
  return { totalAuto: entries.length, correctAuto, partialAuto, wrongAuto: entries.length - correctAuto - partialAuto - unansweredAuto, unansweredAuto, percentAuto: entries.length ? Math.round(entries.reduce((s, e) => s + e.points, 0) / entries.length * 100) : 0, byTask };
}
export function generateFunctionsWorksheet(raw: unknown, language = "nb", showAnswerKey = false, random = Math.random): FunctionsWorksheet {
  const settings = normalizeFunctionsSettings(raw), lang = normalizeMathWorksheetLanguage(language), c = getFunctionsCopy(lang);
  const pick = (n: number) => Math.max(0, Math.min(n - 1, Math.floor(random() * n)));
  const tasks: FunctionsTask[] = [], used = new Set<string>();
  for (let i = 0; i < settings.taskCount; i++) {
    const type = settings.taskType === "mixed" ? FUNCTIONS_TASK_TYPES[i % 4] : settings.taskType;
    let task: FunctionsTask, key: string, tries = 0;
    do {
      const variant = Math.floor(i / (settings.taskType === "mixed" ? 4 : 1));
      let a = 1 + pick(4), b = 1 + pick(8);
      if (settings.level === "basic") { if (variant % 2) b = 0; else a = 1; }
      else if (settings.level === "standard") { if (variant % 2) a *= -1; b = pick(13) - 6; }
      else { a = (1 + pick(6)) / 2 * (variant % 2 ? -1 : 1); b = (pick(17) - 8) / 2; }
      const story = type === "rule" && settings.level === "advanced" && variant % 2 === 0;
      if (story) { a = (1 + pick(8)) / 2; b = 2 + pick(9); }
      const start = settings.level === "basic" || story ? pick(3) : pick(5) - 3;
      const xs = type === "machine" ? [settings.level === "basic" ? 1 + pick(20) : pick(31) - 15] : type === "rule" ? [0, 1, 2, 3] : [start, start + 1, start + 2];
      task = { id: "functions_" + (i + 1), type, a, b, xs, missingInput: type === "machine" && variant % 3 === 2, plot: type === "graph" && variant % 2 === 1, story };
      key = JSON.stringify({ ...task, id: "" });
    } while (used.has(key) && ++tries < 30);
    used.add(key); tasks.push(task);
  }
  return { version: 1, kind: "functions", language: lang, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey };
}
export function sanitizeFunctionsWorksheet(raw: unknown): FunctionsWorksheet | null {
  try {
    if (!record(raw) || raw.version !== 1 || raw.kind !== "functions" || !Array.isArray(raw.tasks)) return null;
    const settings = normalizeFunctionsSettings(raw.settings), ids = new Set<string>();
    if (raw.tasks.length !== settings.taskCount) return null;
    const tasks = raw.tasks.map((t): FunctionsTask => {
      if (!record(t) || typeof t.id !== "string" || !t.id || t.id.length > 100 || ids.has(t.id) || !FUNCTIONS_TASK_TYPES.includes(t.type as FunctionsTask["type"]) || settings.taskType !== "mixed" && t.type !== settings.taskType || !bounded(t.a, -8, 8) || t.a === 0 || !bounded(t.b, -20, 20) || !Array.isArray(t.xs) || !t.xs.every(x => bounded(x, -30, 30) && Number.isInteger(x)) || new Set(t.xs).size !== t.xs.length || typeof t.missingInput !== "boolean" || typeof t.plot !== "boolean" || typeof t.story !== "boolean") throw Error("task");
      const type = t.type as FunctionsTask["type"];
      if (t.xs.length !== (type === "machine" ? 1 : type === "rule" ? 4 : 3) || type !== "machine" && t.missingInput || type !== "graph" && t.plot || type !== "rule" && t.story) throw Error("shape");
      ids.add(t.id);
      return { id: t.id, type, a: t.a, b: t.b, xs: [...t.xs], missingInput: t.missingInput, plot: t.plot, story: t.story };
    });
    const language = normalizeMathWorksheetLanguage(raw.language), c = getFunctionsCopy(language);
    return { version: 1, kind: "functions", language, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey: raw.showAnswerKey === true };
  } catch { return null; }
}
