export const OPERATORS = ["+", "-", "*", "/", "^"] as const;
export type Operator = typeof OPERATORS[number];
export type ExpressionToken = number | Operator | "(" | ")";
const finite = (value: number) => Number.isFinite(value) && Math.abs(value) <= 1_000_000;
export function applyOperation(left: number, operator: Operator, right: number): number | null {
  if (operator === "/" && Math.abs(right) < 1e-12 || operator === "^" && left === 0 && right === 0) return null;
  const value = operator === "+" ? left + right : operator === "-" ? left - right : operator === "*" ? left * right : operator === "/" ? left / right : left ** right;
  return finite(value) ? value : null;
}
/** A bounded arithmetic parser. No JavaScript evaluation or executable input. */
export function evaluateExpression(tokens: readonly ExpressionToken[]): number | null {
  if (!tokens.length || tokens.length > 31) return null;
  let index = 0, depth = 0;
  function primary(): number {
    const token = tokens[index++];
    if (typeof token === "number" && finite(token)) return token;
    if (token !== "(" || ++depth > 6) throw Error("expression");
    const value = sum();
    if (tokens[index++] !== ")") throw Error("parenthesis");
    depth--; return value;
  }
  function apply(left: number, operator: Operator, right: number): number {
    const value = applyOperation(left, operator, right);
    if (value === null) throw Error("operation"); return value;
  }
  function power(): number {
    const left = primary();
    return tokens[index] === "^" ? (index++, apply(left, "^", power())) : left;
  }
  function product(): number {
    let value = power();
    while (tokens[index] === "*" || tokens[index] === "/") value = apply(value, tokens[index++] as Operator, power());
    return value;
  }
  function sum(): number {
    let value = product();
    while (tokens[index] === "+" || tokens[index] === "-") value = apply(value, tokens[index++] as Operator, product());
    return value;
  }
  try { const value = sum(); return index === tokens.length && finite(value) ? value : null; } catch { return null; }
}
function removeSingletonParentheses(raw: readonly ExpressionToken[]): ExpressionToken[] {
  const tokens = [...raw];
  for (let i = 0; i < tokens.length - 2; i++) {
    if (tokens[i] === "(" && typeof tokens[i + 1] === "number" && tokens[i + 2] === ")") { tokens.splice(i, 3, tokens[i + 1]); i = -1; }
  }
  return tokens;
}
export function firstOperationIndex(tokens: readonly ExpressionToken[]): number {
  let start = 0, end = tokens.length, opening = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === "(") opening = i + 1;
    if (tokens[i] === ")") { start = opening; end = i; break; }
  }
  const indices = Array.from({ length: end - start }, (_, i) => start + i);
  return indices.filter(i => tokens[i] === "^").at(-1) ?? indices.find(i => tokens[i] === "*" || tokens[i] === "/") ?? indices.find(i => tokens[i] === "+" || tokens[i] === "-") ?? -1;
}
export function reductionTrace(raw: readonly ExpressionToken[]): ExpressionToken[][] {
  if (evaluateExpression(raw) === null) return [];
  let tokens = removeSingletonParentheses(raw);
  const steps: ExpressionToken[][] = [[...raw]];
  for (let attempt = 0; tokens.length > 1 && attempt < 16; attempt++) {
    const i = firstOperationIndex(tokens), left = tokens[i - 1], right = tokens[i + 1];
    if (i < 0 || typeof left !== "number" || typeof right !== "number") return [];
    const result = applyOperation(left, tokens[i] as Operator, right);
    if (result === null) return [];
    tokens.splice(i - 1, 3, result); tokens = removeSingletonParentheses(tokens); steps.push([...tokens]);
  }
  return tokens.length === 1 ? steps : [];
}
export function formatOrderNumber(value: number, language: string): string {
  return String(Object.is(value, -0) ? 0 : Math.round(value * 1e8) / 1e8).replace(".", language === "en" ? "." : ",");
}
export function operatorSymbol(operator: Operator): string { return operator === "*" ? "×" : operator === "/" ? "÷" : operator === "-" ? "−" : operator === "^" ? "aᵇ" : "+"; }
export function expressionText(tokens: readonly ExpressionToken[], language: string): string {
  return tokens.map((token, i) => {
    if (typeof token === "number") {
      if (tokens[i - 1] === "^") return ["⁰", "¹", "²", "³", "⁴"][token] ?? "^(" + formatOrderNumber(token, language) + ")";
      const text = formatOrderNumber(token, language).replace("-", "−"); return token < 0 ? "(" + text + ")" : text;
    }
    return token === "^" ? "" : token === "(" || token === ")" ? token : " " + operatorSymbol(token) + " ";
  }).join("");
}
export function parseOrderNumber(raw: string): number | null {
  const text = raw.trim().replaceAll("−", "-").replace(",", ".");
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) && finite(Number(text)) ? Number(text) : null;
}
export function sameOrderNumber(a: number | null, b: number): boolean { return a !== null && Math.abs(a - b) < 1e-8; }
