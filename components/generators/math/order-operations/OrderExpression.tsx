import type { ReactNode } from "react";
import { OPERATORS, formatOrderNumber, operatorSymbol, type ExpressionToken, type Operator } from "@/lib/math/order-operations/expression";
import type { OrderOperationsTask } from "@/lib/math/order-operations/worksheet";

export default function OrderExpression({ tokens, language, highlightIndex = -1, task, values = [], paper = false }: {
  tokens: readonly ExpressionToken[]; language: string; highlightIndex?: number; task?: OrderOperationsTask; values?: readonly string[]; paper?: boolean;
}) {
  let operatorIndex = 0, numberIndex = 0;
  const display: (ExpressionToken | "?")[] = [];
  for (const token of tokens) {
    if (task?.type === "parentheses" && typeof token === "number") {
      if (!paper && values[0] === String(numberIndex)) display.push("(");
      display.push(token);
      if (!paper && values[1] === String(numberIndex)) display.push(")");
      numberIndex++;
    } else if (task?.type === "operators" && OPERATORS.includes(token as Operator)) display.push(!paper && task.operators.includes(values[operatorIndex] as Operator) ? values[operatorIndex++] as Operator : (operatorIndex++, "?"));
    else display.push(token);
  }
  let hole = 0;
  function render(start: number, end: number): ReactNode[] {
    const nodes: ReactNode[] = [];
    for (let i = start; i < end; i++) {
      const token = display[i];
      if (token === "^" && i + 1 < end) {
        let exponentEnd = i + 2;
        if (display[i + 1] === "(") {
          let depth = 0; exponentEnd = -1;
          for (let j = i + 1; j < end; j++) { if (display[j] === "(") depth++; if (display[j] === ")" && --depth === 0) { exponentEnd = j + 1; break; } }
        }
        if (exponentEnd > i + 1) { nodes.push(<sup key={i} data-first-operation={i === highlightIndex || undefined}>{render(i + 1, exponentEnd)}</sup>); i = exponentEnd - 1; continue; }
      }
      if (typeof token === "number") { const text = formatOrderNumber(token, language).replace("-", "−"); nodes.push(<span key={i}>{token < 0 ? "(" + text + ")" : text}</span>); }
      else if (token === "?") nodes.push(<span key={i} className="order-op-hole">□<small>{++hole}</small></span>);
      else nodes.push(<span key={i} data-first-operation={i === highlightIndex || undefined} className={token === "(" || token === ")" ? "order-paren" : "order-sign"}>{token === "(" || token === ")" ? token : token === "^" ? "^" : operatorSymbol(token)}</span>);
    }
    return nodes;
  }
  return <span className="order-expression">{render(0, display.length)}</span>;
}
