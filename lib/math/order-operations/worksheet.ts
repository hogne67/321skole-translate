import { normalizeMathWorksheetLanguage, type MathWorksheetLanguage } from "../taxonomy";
import { ORDER_OPERATIONS_MAX_TASK_COUNT, orderOperationsPageCapacity } from "./printLayout";
import { getOrderOperationsCopy } from "./copy";
import { OPERATORS, evaluateExpression, expressionText, formatOrderNumber, parseOrderNumber, reductionTrace, sameOrderNumber, type ExpressionToken, type Operator } from "./expression";
export { getOrderOperationsCopy } from "./copy";
export const ORDER_OPERATIONS_TASK_TYPES = ["calculate", "parentheses", "operators", "error"] as const;
export const ORDER_OPERATIONS_MODES = [...ORDER_OPERATIONS_TASK_TYPES, "mixed"] as const;
export const ORDER_OPERATIONS_LEVELS = ["basic", "standard", "advanced"] as const;
export type OrderOperationsMode = typeof ORDER_OPERATIONS_MODES[number];
export type OrderOperationsLevel = typeof ORDER_OPERATIONS_LEVELS[number];
export type OrderOperationsSettings = { taskType: OrderOperationsMode; level: OrderOperationsLevel; taskCount: number; showSupport: boolean };
export type OrderOperationsStep = { tokens: ExpressionToken[] };
export type OrderOperationsTask = { id: string; type: typeof ORDER_OPERATIONS_TASK_TYPES[number]; tokens: ExpressionToken[]; target: number; steps: OrderOperationsStep[]; operators: Operator[] };
export type OrderOperationsAnswer = { values: string[]; working: string };
export type OrderOperationsWorksheet = { version: 1; kind: "order_operations"; language: MathWorksheetLanguage; title: string; instructions: string; settings: OrderOperationsSettings; tasks: OrderOperationsTask[]; showAnswerKey: boolean };
export const DEFAULT_ORDER_OPERATIONS_SETTINGS: OrderOperationsSettings = { taskType: "calculate", level: "basic", taskCount: orderOperationsPageCapacity("calculate").first, showSupport: true };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export function normalizeOrderOperationsSettings(raw: unknown): OrderOperationsSettings {
  if (!record(raw)) throw Error("INVALID_SETTINGS");
  const s = { ...DEFAULT_ORDER_OPERATIONS_SETTINGS, ...raw };
  if (!ORDER_OPERATIONS_MODES.includes(s.taskType) || !ORDER_OPERATIONS_LEVELS.includes(s.level) || !Number.isInteger(s.taskCount) || s.taskCount < 1 || s.taskCount > ORDER_OPERATIONS_MAX_TASK_COUNT || typeof s.showSupport !== "boolean") throw Error("INVALID_SETTINGS");
  return { taskType: s.taskType, level: s.level, taskCount: s.taskCount, showSupport: s.showSupport };
}
export function operatorsForLevel(level: OrderOperationsLevel): Operator[] { return level === "basic" ? ["+", "-", "*"] : level === "standard" ? ["+", "-", "*", "/"] : [...OPERATORS]; }
export function readOrderOperationsAnswer(raw: unknown): OrderOperationsAnswer {
  return { values: record(raw) && Array.isArray(raw.values) ? raw.values.slice(0, 4).map(value => typeof value === "string" ? value.slice(0, 40) : "") : [], working: record(raw) && typeof raw.working === "string" ? raw.working.slice(0, 2000) : "" };
}
export function numberPositions(task: OrderOperationsTask): number[] { return task.tokens.flatMap((token, i) => typeof token === "number" ? [i] : []); }
export function operatorPositions(task: OrderOperationsTask): number[] { return task.tokens.flatMap((token, i) => OPERATORS.includes(token as Operator) ? [i] : []); }
export function parenthesizedTokens(task: OrderOperationsTask, values: readonly string[]): ExpressionToken[] | null {
  const positions = numberPositions(task);
  if (!/^\d+$/.test(values[0] ?? "") || !/^\d+$/.test(values[1] ?? "")) return null;
  const start = Number(values[0]), end = Number(values[1]);
  if (start < 0 || end >= positions.length || start >= end) return null;
  return task.tokens.flatMap((token, i): ExpressionToken[] => [...(i === positions[start] ? ["(" as const] : []), token, ...(i === positions[end] ? [")" as const] : [])]);
}
export function filledOperatorTokens(task: OrderOperationsTask, values: readonly string[]): ExpressionToken[] | null {
  const positions = operatorPositions(task);
  if (positions.some((_, i) => !task.operators.includes(values[i] as Operator))) return null;
  const tokens = [...task.tokens]; positions.forEach((position, i) => { tokens[position] = values[i] as Operator; }); return tokens;
}
export function errorStep(task: OrderOperationsTask): number {
  return task.steps.findIndex((step, i) => i > 0 && !sameOrderNumber(evaluateExpression(step.tokens), task.target));
}
/** Enumerate the bounded structured choices, so equivalent alternatives are accepted. */
export function orderOperationsSolutions(task: OrderOperationsTask): string[][] {
  const solutions: string[][] = [];
  if (task.type === "parentheses") {
    const count = numberPositions(task).length;
    for (let start = 0; start < count - 1; start++) for (let end = start + 1; end < count; end++) {
      const values = [String(start), String(end)], tokens = parenthesizedTokens(task, values);
      if (tokens && sameOrderNumber(evaluateExpression(tokens), task.target)) solutions.push(values);
    }
  } else if (task.type === "operators") {
    const count = operatorPositions(task).length;
    function search(values: string[]) {
      if (values.length === count) {
        const tokens = filledOperatorTokens(task, values);
        if (tokens && sameOrderNumber(evaluateExpression(tokens), task.target)) solutions.push(values); return;
      }
      for (const operator of task.operators) search([...values, operator]);
    }
    search([]);
  } else solutions.push(task.type === "error" ? [String(errorStep(task)), String(task.target)] : [String(task.target)]);
  return solutions;
}
export function orderOperationsTaskPrompt(task: OrderOperationsTask, language: string): string {
  const c = getOrderOperationsCopy(language);
  return c[task.type + "Prompt" as "calculatePrompt" | "parenthesesPrompt" | "operatorsPrompt" | "errorPrompt"];
}
export function orderOperationsAnswerText(task: OrderOperationsTask, language: string): string {
  const c = getOrderOperationsCopy(language), values = orderOperationsSolutions(task)[0] ?? [];
  if (task.type === "parentheses" || task.type === "operators") {
    const tokens = task.type === "parentheses" ? parenthesizedTokens(task, values) : filledOperatorTokens(task, values);
    return c.example + ": " + (tokens ? expressionText(tokens, language) : "") + " = " + formatOrderNumber(task.target, language);
  }
  return task.type === "error" ? c.step + " " + errorStep(task) + " · " + c.answer + ": " + formatOrderNumber(task.target, language) : formatOrderNumber(task.target, language);
}
export function gradeOrderOperationsTask(task: OrderOperationsTask, raw: unknown) {
  const answer = readOrderOperationsAnswer(raw), solutions = orderOperationsSolutions(task), expected = solutions[0] ?? [];
  const count = task.type === "calculate" ? 1 : task.type === "operators" ? operatorPositions(task).length : 2;
  const answered = Array.from({ length: count }, (_, i) => !!answer.values[i]?.trim());
  let fields: { isAnswered: boolean; isCorrect: boolean }[];
  if (task.type === "calculate" || task.type === "error") {
    fields = answered.map((isAnswered, i) => ({ isAnswered, isCorrect: i === 0 && task.type === "error" ? /^\d+$/.test(answer.values[i] ?? "") && Number(answer.values[i]) === errorStep(task) : sameOrderNumber(parseOrderNumber(answer.values[i] ?? ""), task.target) }));
  } else {
    const compatible = solutions.some(solution => solution.every((value, i) => !answered[i] || value === answer.values[i]));
    fields = answered.map(isAnswered => ({ isAnswered, isCorrect: isAnswered && compatible }));
  }
  const points = fields.filter(field => field.isCorrect).length / count;
  return { type: "order_operations" as const, points, isCorrect: points === 1, isPartial: points > 0 && points < 1, isAnswered: answered.some(Boolean) || !!answer.working.trim(), fields, studentAnswer: answer, correctAnswer: expected.join("; ") };
}
export function gradeOrderOperationsWorksheet(worksheet: OrderOperationsWorksheet, answers: Record<string, unknown>) {
  const byTask = Object.fromEntries(worksheet.tasks.map(task => [task.id, gradeOrderOperationsTask(task, answers[task.id])])), entries = Object.values(byTask);
  const correctAuto = entries.filter(e => e.isCorrect).length, partialAuto = entries.filter(e => e.isPartial).length, unansweredAuto = entries.filter(e => !e.isAnswered).length;
  return { totalAuto: entries.length, correctAuto, partialAuto, wrongAuto: entries.length - correctAuto - partialAuto - unansweredAuto, unansweredAuto, percentAuto: entries.length ? Math.round(entries.reduce((sum, e) => sum + e.points, 0) / entries.length * 100) : 0, byTask };
}
export function generateOrderOperationsWorksheet(raw: unknown, language = "nb", showAnswerKey = false, random = Math.random): OrderOperationsWorksheet {
  const settings = normalizeOrderOperationsSettings(raw), lang = normalizeMathWorksheetLanguage(language), c = getOrderOperationsCopy(lang);
  const pick = (n: number) => Math.max(0, Math.min(n - 1, Math.floor(random() * n)));
  function expression(variant: number): ExpressionToken[] {
    const a = 2 + pick(8), b = 2 + pick(7), d = 1 + pick(6), factor = 2 + pick(4);
    if (settings.level === "basic") return variant % 3 === 0 ? [a, "+", b, "*", factor] : variant % 3 === 1 ? [a, "*", b, "-", d] : [a, "-", b, "+", factor, "*", d];
    if (settings.level === "standard") return variant % 3 === 0 ? ["(", a, "+", b, ")", "*", factor] : variant % 3 === 1 ? [a, "*", "(", b, "-", d, ")", "+", factor] : [a, "+", b * 2, "/", 2, "*", factor];
    const signed = variant % 2 ? -a : a, decimal = b / 2;
    return variant % 3 === 0 ? ["(", signed, "+", decimal, ")", "*", 2, "-", d, "^", 2] : variant % 3 === 1 ? [signed, "^", 2, "-", "(", decimal, "*", 2, "+", d, ")"] : ["(", signed, "-", decimal, ")", "/", 2, "+", factor, "^", 2];
  }
  const tasks: OrderOperationsTask[] = [], used = new Set<string>();
  for (let i = 0; i < settings.taskCount; i++) {
    const type = settings.taskType === "mixed" ? ORDER_OPERATIONS_TASK_TYPES[i % 4] : settings.taskType;
    let task: OrderOperationsTask | null = null, key = "", attempts = 0;
    do {
      const variant = Math.floor(i / (settings.taskType === "mixed" ? 4 : 1)) + attempts;
      let tokens = expression(variant), target = evaluateExpression(tokens)!;
      let steps: OrderOperationsStep[] = [], operators: Operator[] = [];
      if (type === "parentheses") {
        tokens = tokens.filter(token => token !== "(" && token !== ")");
        const temporary: OrderOperationsTask = { id: "", type, tokens, target: 0, steps: [], operators: [] };
        const count = numberPositions(temporary).length, options: number[] = [];
        for (let start = 0; start < count - 1; start++) for (let end = start + 1; end < count; end++) {
          const value = evaluateExpression(parenthesizedTokens(temporary, [String(start), String(end)])!);
          if (value !== null && !sameOrderNumber(value, evaluateExpression(tokens)!) && Math.abs(value) <= 1000 && sameOrderNumber(value, Math.round(value * 100) / 100)) options.push(Math.round(value * 100) / 100);
        }
        if (!options.length) { task = null; attempts++; continue; } target = options[pick(options.length)];
      } else if (type === "operators") {
        const a = 2 + pick(8), b = 1 + pick(8), d = 2 + pick(4);
        tokens = settings.level === "basic" ? [a, "+", b, "*", d] : settings.level === "standard" ? ["(", a, "+", b, ")", "*", d] : [variant % 2 ? -a : a, "^", 2, "-", b / 2];
        target = evaluateExpression(tokens)!; operators = operatorsForLevel(settings.level);
      } else if (type === "error") {
        const trace = reductionTrace(tokens);
        let index = 1 + pick(trace.length - 1), wrong = [...trace[index]];
        const position = wrong.findIndex(token => typeof token === "number"); wrong[position] = (wrong[position] as number) + 1 + pick(3);
        if (evaluateExpression(wrong) === null || sameOrderNumber(evaluateExpression(wrong), target)) { index = trace.length - 1; wrong = [target + 1]; }
        const continuation = reductionTrace(wrong);
        steps = [...trace.slice(0, index), ...continuation].map(tokens => ({ tokens }));
      }
      task = { id: "order_operations_" + (i + 1), type, tokens, target, steps, operators };
      key = JSON.stringify({ ...task, id: "" }); attempts++;
    } while ((!task || used.has(key)) && attempts < 40);
    if (!task) throw Error("GENERATION_FAILED");
    used.add(key); tasks.push(task);
  }
  return { version: 1, kind: "order_operations", language: lang, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey };
}
export function sanitizeOrderOperationsWorksheet(raw: unknown): OrderOperationsWorksheet | null {
  try {
    if (!record(raw) || raw.version !== 1 || raw.kind !== "order_operations" || !Array.isArray(raw.tasks)) return null;
    const settings = normalizeOrderOperationsSettings(raw.settings), ids = new Set<string>();
    if (raw.tasks.length !== settings.taskCount) return null;
    function tokens(value: unknown): ExpressionToken[] {
      if (!Array.isArray(value) || value.length > 31 || !value.every(token => typeof token === "number" ? Number.isFinite(token) && Math.abs(token) <= 1_000_000 : ["(", ")", ...OPERATORS].includes(token)) || evaluateExpression(value) === null) throw Error("tokens");
      return [...value];
    }
    const tasks = raw.tasks.map((value): OrderOperationsTask => {
      if (!record(value) || typeof value.id !== "string" || !value.id || value.id.length > 100 || ids.has(value.id) || !ORDER_OPERATIONS_TASK_TYPES.includes(value.type as OrderOperationsTask["type"]) || settings.taskType !== "mixed" && value.type !== settings.taskType || typeof value.target !== "number" || !Number.isFinite(value.target) || Math.abs(value.target) > 1_000_000 || !Array.isArray(value.steps) || !Array.isArray(value.operators)) throw Error("task");
      const type = value.type as OrderOperationsTask["type"], source = tokens(value.tokens);
      const task: OrderOperationsTask = { id: value.id, type, tokens: source, target: value.target, steps: [], operators: [] };
      if (type === "error") {
        if (value.steps.length < 2 || value.steps.length > 10) throw Error("steps");
        task.steps = value.steps.map(step => { if (!record(step)) throw Error("step"); return { tokens: tokens(step.tokens) }; });
        if (JSON.stringify(task.steps[0].tokens) !== JSON.stringify(source) || task.steps.at(-1)!.tokens.length !== 1) throw Error("trace");
        const first = errorStep(task), wrong = evaluateExpression(task.steps[first]?.tokens ?? []);
        if (first < 1 || task.steps.some((step, i) => i >= first && !sameOrderNumber(evaluateExpression(step.tokens), wrong!))) throw Error("error");
      } else if (value.steps.length) throw Error("steps");
      if (type === "operators") {
        task.operators = operatorsForLevel(settings.level);
        if (JSON.stringify(value.operators) !== JSON.stringify(task.operators) || operatorPositions(task).length < 1 || operatorPositions(task).length > 3) throw Error("operators");
      } else if (value.operators.length) throw Error("operators");
      if (type === "parentheses") {
        if (source.includes("(") || source.includes(")") || numberPositions(task).length > 6 || sameOrderNumber(evaluateExpression(source), task.target)) throw Error("parentheses");
      } else if (!sameOrderNumber(evaluateExpression(source), task.target)) throw Error("target");
      if (!orderOperationsSolutions(task).length) throw Error("solution");
      ids.add(task.id); return task;
    });
    const language = normalizeMathWorksheetLanguage(raw.language), c = getOrderOperationsCopy(language);
    return { version: 1, kind: "order_operations", language, title: c.title, instructions: c.instructions, settings, tasks, showAnswerKey: raw.showAnswerKey === true };
  } catch { return null; }
}
