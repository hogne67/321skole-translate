import { normalizeMathWorksheetLanguage, type MathWorksheetLanguage } from "../taxonomy";
import { getProbabilityCopy, probabilityTemplate as template } from "./copy";
import { PROBABILITY_MAX_TASK_COUNT } from "./printLayout";
import { PROBABILITY_ANSWER_FORMATS, type ProbabilityAnswerFormat } from "./answerFormat";
export { getProbabilityCopy } from "./copy";
export const PROBABILITY_TASK_TYPES = ["classify", "probability", "compare", "compound"] as const;
export const PROBABILITY_MODES = [...PROBABILITY_TASK_TYPES, "mixed"] as const;
export const PROBABILITY_LEVELS = ["easy", "medium", "hard"] as const;
export type ProbabilitySettings = { taskType: typeof PROBABILITY_MODES[number]; level: typeof PROBABILITY_LEVELS[number]; showSupport: boolean; taskCount: number };
export type ProbabilityExperiment = { kind: "bag" | "spinner" | "die" | "coin"; counts: number[] };
export type ProbabilityTask = { id: string; type: typeof PROBABILITY_TASK_TYPES[number]; level: ProbabilitySettings["level"]; experiment: ProbabilityExperiment; other: ProbabilityExperiment | null; event: number[]; sum: number | null; replacement: boolean };
export type ProbabilityAnswer = { value: string; favourable: string; working: string; format?: ProbabilityAnswerFormat };
export type ProbabilityWorksheet = { version: 1; kind: "probability"; language: MathWorksheetLanguage; title: string; instructions: string; settings: ProbabilitySettings; tasks: ProbabilityTask[]; showAnswerKey: boolean };
export const DEFAULT_PROBABILITY_SETTINGS: ProbabilitySettings = { taskType: "probability", level: "easy", taskCount: 6, showSupport: true };
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export const probabilityTotal = (experiment: ProbabilityExperiment) => experiment.counts.reduce((sum, count) => sum + count, 0);
export function normalizeProbabilitySettings(v: unknown): ProbabilitySettings {
  if (!record(v) || !PROBABILITY_MODES.includes(v.taskType as ProbabilitySettings["taskType"]) || !PROBABILITY_LEVELS.includes(v.level as ProbabilitySettings["level"]) || typeof v.showSupport !== "boolean" || !Number.isInteger(v.taskCount) || Number(v.taskCount) < 1 || Number(v.taskCount) > PROBABILITY_MAX_TASK_COUNT) throw new Error("INVALID_SETTINGS");
  return { taskType: v.taskType as ProbabilitySettings["taskType"], level: v.level as ProbabilitySettings["level"], taskCount: Number(v.taskCount), showSupport: v.showSupport };
}
export function probabilityFraction(n: number, d: number) {
  const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
  const g = gcd(n, d); return `${n / g}/${d / g}`;
}
export function probabilityOutcomes(task: ProbabilityTask) {
  const total = probabilityTotal(task.experiment), counts = task.experiment.counts;
  if (task.type !== "compound") return { favourable: task.event.reduce((s, i) => s + counts[i], 0), total };
  if (task.experiment.kind === "die") {
    let favourable = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === task.sum) favourable++;
    return { favourable, total: 36 };
  }
  const [a, b] = task.event;
  return { favourable: counts[a] * Math.max(0, counts[b] - (!task.replacement && a === b ? 1 : 0)), total: total * (task.replacement ? total : total - 1) };
}
export function probabilityChoices(task: ProbabilityTask) {
  return task.type === "compare" ? ["A", "B", "equal"] as const : task.level === "easy" ? ["impossible", "possible", "certain"] as const : ["impossible", "unlikely", "even", "likely", "certain"] as const;
}
export function probabilityExpected(task: ProbabilityTask): { value: string; favourable?: string } {
  const { favourable: n, total: d } = probabilityOutcomes(task);
  if (task.type === "classify") return { value: n === 0 ? "impossible" : n === d ? "certain" : task.level === "easy" ? "possible" : n * 2 === d ? "even" : n * 2 < d ? "unlikely" : "likely" };
  if (task.type === "compare" && task.other) {
    const difference = task.experiment.counts[0] * probabilityTotal(task.other) - task.other.counts[0] * d;
    return { value: difference > 0 ? "A" : difference < 0 ? "B" : "equal" };
  }
  return { value: probabilityFraction(n, d), ...(task.type === "compound" ? { favourable: String(n) } : {}) };
}
export function probabilityMatches(raw: string, n: number, d: number): boolean {
  const text = raw.trim();
  const fraction = /^(\d{1,7})\s*\/\s*(\d{1,7})$/.exec(text);
  if (fraction) return Number(fraction[2]) > 0 && Number(fraction[1]) * d === n * Number(fraction[2]);
  const decimal = /^(\d{1,3})(?:[.,](\d{1,6}))?\s*(%)?$/.exec(text);
  if (!decimal) return false;
  const value = Number(`${decimal[1]}.${decimal[2] ?? "0"}`), expected = n / d * (decimal[3] ? 100 : 1);
  if (value < 0 || value > (decimal[3] ? 100 : 1)) return false;
  if (Math.abs(value - expected) < 1e-10) return true;
  const digits = decimal[2]?.length ?? 0;
  return digits >= 2 && Math.abs(value - Math.round(expected * 10 ** digits) / 10 ** digits) < 1e-10;
}
export function readProbabilityAnswer(value: unknown): ProbabilityAnswer {
  return { value: record(value) && typeof value.value === "string" ? value.value.slice(0, 40) : "", favourable: record(value) && typeof value.favourable === "string" ? value.favourable.slice(0, 40) : "", working: record(value) && typeof value.working === "string" ? value.working.slice(0, 2000) : "", ...(record(value) && PROBABILITY_ANSWER_FORMATS.includes(value.format as ProbabilityAnswerFormat) ? { format: value.format as ProbabilityAnswerFormat } : {}) };
}
export function gradeProbabilityTask(task: ProbabilityTask, value: unknown) {
  const answer = readProbabilityAnswer(value), expected = probabilityExpected(task), outcomes = probabilityOutcomes(task);
  const fields = { value: task.type === "classify" || task.type === "compare" ? answer.value === expected.value : probabilityMatches(answer.value, outcomes.favourable, outcomes.total), ...(task.type === "compound" ? { favourable: /^\d+$/.test(answer.favourable.trim()) && Number(answer.favourable) === outcomes.favourable } : {}) };
  const points = Object.values(fields).filter(Boolean).length / Object.keys(fields).length;
  const isAnswered = !!(answer.value.trim() || (task.type === "compound" && answer.favourable.trim()) || answer.working.trim());
  return { type: "probability" as const, points, isAnswered, isCorrect: points === 1, isPartial: points > 0 && points < 1, fields, studentAnswer: answer, correctAnswer: expected };
}
export function gradeProbabilityWorksheet(worksheet: ProbabilityWorksheet, answers: Record<string, unknown>) {
  const byTask = Object.fromEntries(worksheet.tasks.map(t => [t.id, gradeProbabilityTask(t, answers[t.id])])), entries = Object.values(byTask);
  const correctAuto = entries.filter(e => e.isCorrect).length, partialAuto = entries.filter(e => e.isPartial).length, unansweredAuto = entries.filter(e => !e.isAnswered).length;
  return { totalAuto: entries.length, correctAuto, partialAuto, wrongAuto: entries.length - correctAuto - partialAuto - unansweredAuto, unansweredAuto, percentAuto: entries.length ? Math.round(entries.reduce((s, e) => s + e.points, 0) / entries.length * 100) : 0, byTask };
}
export function generateProbabilityWorksheet(raw: unknown, language = "nb", showAnswerKey = false, random = Math.random): ProbabilityWorksheet {
  const settings = normalizeProbabilitySettings(raw), lang = normalizeMathWorksheetLanguage(language), copy = getProbabilityCopy(lang);
  const pick = (n: number) => Math.max(0, Math.min(n - 1, Math.floor(random() * n)));
  const bag = (): ProbabilityExperiment => ({ kind: "bag", counts: [1 + pick(settings.level === "easy" ? 4 : 8), 1 + pick(settings.level === "easy" ? 4 : 8), settings.level === "easy" ? 0 : 1 + pick(6)] });
  const tasks: ProbabilityTask[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < settings.taskCount; i++) {
    const type = settings.taskType === "mixed" ? PROBABILITY_TASK_TYPES[i % 4] : settings.taskType;
    let task: ProbabilityTask;
    let attempts = 0;
    do {
      const experiment = bag();
      task = { id: `probability-${i + 1}`, type, level: settings.level, experiment, event: [pick(3)], other: null, sum: null, replacement: true };
      if (type === "compound") {
        if (settings.level === "easy") { task.experiment = { kind: "coin", counts: [1, 1] }; task.event = [pick(2), pick(2)]; }
        else if (settings.level === "medium") { task.experiment = { kind: "die", counts: [1, 1, 1, 1, 1, 1] }; task.event = []; task.sum = 2 + pick(11); }
        else { task.event = [pick(3), pick(3)]; task.replacement = i % 2 === 0; }
      } else if (type === "compare") {
        task.event = [0]; task.other = bag();
        if (i % 3 === 2) task.other.counts = experiment.counts.map(n => n * (settings.level === "easy" ? 1 : 2));
        // Keep visual diagrams small enough for a paper task.
        if (probabilityTotal(task.other) > 24) task.other.counts = [...experiment.counts];
      } else {
        const kind = ["bag", "spinner", "die", "coin"][i % 4] as ProbabilityExperiment["kind"];
        task.experiment = kind === "die" ? { kind, counts: [1, 1, 1, 1, 1, 1] } : kind === "coin" ? { kind, counts: [1, 1] } : kind === "spinner" ? { kind, counts: [1 + pick(3), 1 + pick(3), pick(3)] } : experiment;
        const length = task.experiment.counts.length;
        task.event = [pick(length)];
        if (settings.level !== "easy" && length > 2 && i % 2) task.event = Array.from({ length }, (_, k) => k).filter(k => k % 2 === 0);
        if (type === "classify" && i % 3 === 0) task.event = [];
        if (type === "classify" && i % 3 === 2) task.event = Array.from({ length }, (_, k) => k);
      }
      attempts++;
    } while (seen.has(JSON.stringify({ ...task, id: "" })) && attempts < 30);
    seen.add(JSON.stringify({ ...task, id: "" })); tasks.push(task);
  }
  return { version: 1, kind: "probability", language: lang, title: copy.title, instructions: copy.instructions, settings, tasks, showAnswerKey };
}
function readExperiment(raw: unknown): ProbabilityExperiment {
  if (!record(raw) || !["bag", "spinner", "die", "coin"].includes(String(raw.kind)) || !Array.isArray(raw.counts) || !raw.counts.every(n => Number.isInteger(n) && n >= 0 && n <= 24)) throw new Error("experiment");
  const experiment = { kind: raw.kind as ProbabilityExperiment["kind"], counts: [...raw.counts] as number[] }, total = probabilityTotal(experiment);
  if (total < 2 || total > 24 || (experiment.kind === "bag" || experiment.kind === "spinner") && experiment.counts.length !== 3 || experiment.kind === "spinner" && total > 12 || experiment.kind === "die" && JSON.stringify(experiment.counts) !== "[1,1,1,1,1,1]" || experiment.kind === "coin" && JSON.stringify(experiment.counts) !== "[1,1]") throw new Error("experiment");
  return experiment;
}
export function sanitizeProbabilityWorksheet(raw: unknown): ProbabilityWorksheet | null {
  try {
    if (!record(raw) || raw.kind !== "probability" || raw.version !== 1 || !Array.isArray(raw.tasks)) return null;
    const settings = normalizeProbabilitySettings(raw.settings), language = normalizeMathWorksheetLanguage(raw.language), copy = getProbabilityCopy(language), ids = new Set<string>();
    if (raw.tasks.length !== settings.taskCount) return null;
    const tasks = raw.tasks.map((r): ProbabilityTask => {
      if (!record(r) || typeof r.id !== "string" || !/^[\w-]{1,80}$/.test(r.id) || ids.has(r.id) || !PROBABILITY_TASK_TYPES.includes(r.type as ProbabilityTask["type"]) || settings.taskType !== "mixed" && settings.taskType !== r.type || r.level !== settings.level || typeof r.replacement !== "boolean") throw new Error("task");
      ids.add(r.id);
      const experiment = readExperiment(r.experiment);
      if (!Array.isArray(r.event) || r.event.length > 6 || !r.event.every(n => Number.isInteger(n) && n >= 0 && n < experiment.counts.length)) throw new Error("event");
      const task: ProbabilityTask = { id: r.id, type: r.type as ProbabilityTask["type"], level: settings.level, experiment, other: r.other === null ? null : readExperiment(r.other), event: [...r.event] as number[], sum: r.sum as number | null, replacement: r.replacement };
      if (task.type === "compound") {
        if (task.other || (task.level === "easy" ? experiment.kind !== "coin" : task.level === "medium" ? experiment.kind !== "die" : experiment.kind !== "bag")) throw new Error("compound");
        if (experiment.kind === "die") { if (!Number.isInteger(task.sum) || Number(task.sum) < 2 || Number(task.sum) > 12 || task.event.length || !task.replacement) throw new Error("dice"); }
        else if (task.sum !== null || task.event.length !== 2 || experiment.kind === "coin" && !task.replacement) throw new Error("draw");
      } else {
        if (task.sum !== null || !task.replacement || new Set(task.event).size !== task.event.length) throw new Error("event");
        if (task.type === "compare" ? !task.other || experiment.kind !== "bag" || task.other.kind !== "bag" || JSON.stringify(task.event) !== "[0]" : task.other !== null) throw new Error("other");
      }
      return task;
    });
    return { version: 1, kind: "probability", language, title: copy.title, instructions: copy.instructions, settings, tasks, showAnswerKey: raw.showAnswerKey === true };
  } catch { return null; }
}
export function probabilityLabels(experiment: ProbabilityExperiment, language: string) {
  const copy = getProbabilityCopy(language);
  return experiment.kind === "die" ? ["1", "2", "3", "4", "5", "6"] : experiment.kind === "coin" ? copy.coin : copy.colors;
}
export function probabilityDescription(experiment: ProbabilityExperiment, language: string) {
  const copy = getProbabilityCopy(language);
  if (experiment.kind === "die") return copy.dieDescription;
  if (experiment.kind === "coin") return copy.coinDescription;
  return template(experiment.kind === "bag" ? copy.bagDescription : copy.spinnerDescription, { items: experiment.counts.map((n, i) => `${copy.colors[i]}: ${n}`).join(", "), total: probabilityTotal(experiment) });
}
export function probabilityTaskPrompt(task: ProbabilityTask, language: string): string {
  const c = getProbabilityCopy(language), labels = probabilityLabels(task.experiment, language);
  if (task.type === "compare") return `A: ${probabilityDescription(task.experiment, language)} B: ${probabilityDescription(task.other!, language)} ${c.comparePrompt}`;
  if (task.type === "compound") return [probabilityDescription(task.experiment, language), template(task.experiment.kind === "coin" ? c.coinTwice : task.experiment.kind === "die" ? c.diceTwice : c.drawTwice, { first: labels[task.event[0]] ?? "", second: labels[task.event[1]] ?? "", sum: task.sum ?? "" }), task.experiment.kind === "bag" ? (task.replacement ? c.replace : c.noReplace) + " " + c.numbered : "", c.compoundPrompt].filter(Boolean).join(" ");
  // Empty/full events are phrased explicitly, including outcomes absent from a bag.
  const event = task.event.length ? task.event.map(i => labels[i]).join(` ${c.or} `) : task.experiment.kind === "die" ? "7" : task.experiment.kind === "coin" ? c.colors[0] : language === "en" ? "yellow" : language === "pt" ? "amarela" : "gul";
  return `${probabilityDescription(task.experiment, language)} ${template(c.eventPrompt, { event })} ${task.type === "classify" ? c.classifyPrompt : c.probabilityPrompt}`;
}
export function probabilityAnswerText(task: ProbabilityTask, language: string) {
  const expected = probabilityExpected(task), c = getProbabilityCopy(language);
  return `${expected.favourable !== undefined ? `${c.favourable}: ${expected.favourable} · ` : ""}${task.type === "classify" || task.type === "compare" ? c[expected.value as "A"] : expected.value}`;
}
export function probabilitySolution(task: ProbabilityTask, language: string) {
  const { favourable, total } = probabilityOutcomes(task);
  if (task.type === "compare") return `A: ${probabilityFraction(task.experiment.counts[0], probabilityTotal(task.experiment))} · B: ${probabilityFraction(task.other!.counts[0], probabilityTotal(task.other!))}`;
  return `${getProbabilityCopy(language).hint} ${favourable}/${total} = ${probabilityFraction(favourable, total)}`;
}
