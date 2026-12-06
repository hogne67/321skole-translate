import { normalizeMathWorksheetLanguage, type MathWorksheetLanguage } from "../taxonomy";
import { ANGLES_MAX_TASK_COUNT, anglesPageCapacity } from "./printLayout";
import { getAnglesCopy } from "./copy";
export { getAnglesCopy } from "./copy";
export const ANGLES_TASK_TYPES = ["read", "draw", "classify", "missing"] as const;
export const ANGLES_MODES = [...ANGLES_TASK_TYPES, "mixed"] as const;
export const ANGLES_LEVELS = ["basic", "standard", "advanced"] as const;
export const ANGLE_CLASSES = ["acute", "right", "obtuse", "straight", "reflex", "full"] as const;
export const ANGLE_RELATIONS = ["straight", "around", "triangle", "quadrilateral"] as const;
export type AnglesMode = typeof ANGLES_MODES[number];
export type AnglesLevel = typeof ANGLES_LEVELS[number];
export type AngleRelation = typeof ANGLE_RELATIONS[number];
export type AnglesSettings = { taskType: AnglesMode; level: AnglesLevel; taskCount: number; showSupport: boolean };
export type AnglesTask = { id: string; type: typeof ANGLES_TASK_TYPES[number]; angle: number; rotation: number; clockwise: boolean; relation: AngleRelation | null; given: number[] };
export type AnglesAnswer = { value: string; working: string };
export type AnglesWorksheet = { version: 1; kind: "angles"; language: MathWorksheetLanguage; title: string; instructions: string; settings: AnglesSettings; tasks: AnglesTask[]; showAnswerKey: boolean };
export const DEFAULT_ANGLES_SETTINGS: AnglesSettings = { taskType: "read", level: "basic", taskCount: anglesPageCapacity("read").first, showSupport: true };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const int = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
export function normalizeAnglesSettings(value: unknown): AnglesSettings {
  if (!record(value)) throw new Error("INVALID_SETTINGS");
  const s = { ...DEFAULT_ANGLES_SETTINGS, ...value };
  if (!ANGLES_MODES.includes(s.taskType) || !ANGLES_LEVELS.includes(s.level) || !int(s.taskCount, 1, ANGLES_MAX_TASK_COUNT) || typeof s.showSupport !== "boolean") throw new Error("INVALID_SETTINGS");
  return { taskType: s.taskType, level: s.level, taskCount: s.taskCount, showSupport: s.showSupport };
}
export function classifyAngle(angle: number): typeof ANGLE_CLASSES[number] { return angle < 90 ? "acute" : angle === 90 ? "right" : angle < 180 ? "obtuse" : angle === 180 ? "straight" : angle < 360 ? "reflex" : "full"; }
export function angleTotal(relation: AngleRelation) { return relation === "straight" || relation === "triangle" ? 180 : 360; }
export function readAnglesAnswer(value: unknown): AnglesAnswer {
  return { value: typeof value === "string" ? value.slice(0, 40) : record(value) && typeof value.value === "string" ? value.value.slice(0, 40) : "", working: record(value) && typeof value.working === "string" ? value.working.slice(0, 2000) : "" };
}
export function parseAngle(value: string): number | null {
  const text = value.trim().replace(/\s*°$/, "");
  return /^\d{1,3}$/.test(text) && Number(text) <= 360 ? Number(text) : null;
}
export function anglesAnswerText(task: AnglesTask, language: string): string { return task.type === "classify" ? getAnglesCopy(language)[classifyAngle(task.angle)] : `${task.angle}°`; }
export function anglesTaskPrompt(task: AnglesTask, language: string): string {
  const c = getAnglesCopy(language);
  if (task.type === "missing" && task.relation) return c.missingPrompt.replace("{given}", c[`${task.relation}Given`].replace("{values}", task.given.map(n => `${n}°`).join(", ")));
  return c[`${task.type}Prompt`].replace("{angle}", String(task.angle));
}
export function anglesTaskHint(task: AnglesTask, language: string): string { const c = getAnglesCopy(language); return task.type === "missing" && task.relation ? c[`${task.relation}Hint`] : c[`${task.type}Hint` as "readHint" | "drawHint" | "classifyHint"]; }
export function anglesSolution(task: AnglesTask, language: string): string { return task.type === "missing" && task.relation ? `${angleTotal(task.relation)}° − ${task.given.map(n => `${n}°`).join(" − ")} = ${task.angle}°` : anglesAnswerText(task, language); }
export function gradeAnglesTask(task: AnglesTask, value: unknown) {
  const answer = readAnglesAnswer(value), parsed = parseAngle(answer.value);
  const isCorrect = task.type === "classify" ? answer.value === classifyAngle(task.angle) : parsed !== null && (task.type === "draw" ? Math.abs(parsed - task.angle) <= 2 : parsed === task.angle);
  return { type: "angles" as const, points: Number(isCorrect), isCorrect, isPartial: false, isAnswered: !!answer.value.trim() || !!answer.working.trim(), studentAnswer: answer, correctAnswer: task.type === "classify" ? classifyAngle(task.angle) : String(task.angle) };
}
export function gradeAnglesWorksheet(worksheet: AnglesWorksheet, answers: Record<string, unknown>) {
  const byTask = Object.fromEntries(worksheet.tasks.map(t => [t.id, gradeAnglesTask(t, answers[t.id])])), entries = Object.values(byTask), correctAuto = entries.filter(e => e.isCorrect).length, unansweredAuto = entries.filter(e => !e.isAnswered).length;
  return { totalAuto: entries.length, correctAuto, partialAuto: 0, wrongAuto: entries.length - correctAuto - unansweredAuto, unansweredAuto, percentAuto: entries.length ? Math.round(correctAuto / entries.length * 100) : 0, byTask };
}
export function generateAnglesWorksheet(raw: unknown, language = "nb", showAnswerKey = false, random = Math.random): AnglesWorksheet {
  const settings = normalizeAnglesSettings(raw), lang = normalizeMathWorksheetLanguage(language), c = getAnglesCopy(lang);
  const pick = (n: number) => Math.max(0, Math.min(n - 1, Math.floor(random() * n)));
  const step = settings.level === "basic" ? 15 : settings.level === "standard" ? 5 : 1;
  const tasks: AnglesTask[] = [], used = new Set<string>();
  for (let i = 0; i < settings.taskCount; i++) {
    const type = settings.taskType === "mixed" ? ANGLES_TASK_TYPES[i % 4] : settings.taskType;
    let task: AnglesTask, key: string, tries = 0;
    do {
      let angle = step * (1 + pick(Math.floor(175 / step))), relation: AngleRelation | null = null, given: number[] = [];
      if (type === "classify") {
        const categories = settings.level === "basic" ? ANGLE_CLASSES.slice(0, 3) : settings.level === "standard" ? ANGLE_CLASSES.slice(0, 4) : ANGLE_CLASSES;
        const category = categories[(Math.floor(i / (settings.taskType === "mixed" ? 4 : 1)) + tries) % categories.length];
        angle = category === "right" ? 90 : category === "straight" ? 180 : category === "full" ? 360 : category === "reflex" ? 180 + step * (1 + pick(Math.floor(175 / step))) : category === "acute" ? step * (1 + pick(Math.floor(85 / step))) : 90 + step * (1 + pick(Math.floor(85 / step)));
      }
      if (type === "draw" && settings.level === "advanced" && i % 3 === 2) angle += 180;
      if (type === "missing") {
        const relations: AngleRelation[] = settings.level === "basic" ? ["straight", "triangle"] : [...ANGLE_RELATIONS];
        relation = relations[(Math.floor(i / (settings.taskType === "mixed" ? 4 : 1)) + tries) % relations.length];
        if (relation === "straight") given = [180 - angle];
        else if (relation === "triangle") { const first = step * (1 + pick(Math.floor(120 / step))); const second = step * (1 + pick(Math.max(1, Math.floor((165 - first) / step)))); given = [first, second]; angle = 180 - first - second; }
        else if (relation === "around") { given = [30 + 5 * pick(19), 30 + 5 * pick(19)]; angle = 360 - given[0] - given[1]; }
        else { const a = 60 + 5 * pick(13), b = 60 + 5 * pick(13), d = 65 + 5 * pick(7); given = [a, b, d]; angle = 360 - a - b - d; }
      }
      task = { id: `angles_${i + 1}`, type, angle, rotation: settings.level === "basic" ? 0 : 30 * pick(12), clockwise: settings.level === "basic" ? false : pick(2) === 1, relation, given };
      key = JSON.stringify({ ...task, id: "" });
    } while (used.has(key) && ++tries < 30);
    used.add(key); tasks.push(task);
  }
  return { version: 1, kind: "angles", language: lang, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey };
}
export function sanitizeAnglesWorksheet(value: unknown): AnglesWorksheet | null {
  try {
    if (!record(value) || value.version !== 1 || value.kind !== "angles" || !Array.isArray(value.tasks)) return null;
    const settings = normalizeAnglesSettings(value.settings);
    if (value.tasks.length !== settings.taskCount) return null;
    const ids = new Set<string>();
    const tasks = value.tasks.map((t): AnglesTask => {
      if (!record(t) || typeof t.id !== "string" || !t.id || t.id.length > 100 || ids.has(t.id) || !ANGLES_TASK_TYPES.includes(t.type as AnglesTask["type"]) || settings.taskType !== "mixed" && t.type !== settings.taskType || !int(t.angle, 1, 360) || !int(t.rotation, 0, 359) || typeof t.clockwise !== "boolean" || !Array.isArray(t.given) || !t.given.every(n => int(n, 1, 359))) throw Error("task");
      ids.add(t.id);
      const type = t.type as AnglesTask["type"];
      if (type === "read" && t.angle >= 180 || type === "draw" && t.angle >= 360) throw Error("range");
      if (type === "missing") {
        if (!ANGLE_RELATIONS.includes(t.relation as AngleRelation)) throw Error("relation");
        const count = t.relation === "straight" ? 1 : t.relation === "quadrilateral" ? 3 : 2;
        if (t.given.length !== count || t.angle + t.given.reduce((a: number, b: number) => a + b, 0) !== angleTotal(t.relation as AngleRelation) || ["triangle", "quadrilateral"].includes(t.relation as string) && (t.angle >= 180 || t.given.some(n => n >= 180))) throw Error("sum");
      } else if (t.relation !== null || t.given.length) throw Error("shape");
      return { id: t.id, type, angle: t.angle, rotation: t.rotation, clockwise: t.clockwise, relation: type === "missing" ? t.relation as AngleRelation : null, given: [...t.given] };
    });
    const language = normalizeMathWorksheetLanguage(value.language), c = getAnglesCopy(language);
    return { version: 1, kind: "angles", language, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey: value.showAnswerKey === true };
  } catch { return null; }
}
