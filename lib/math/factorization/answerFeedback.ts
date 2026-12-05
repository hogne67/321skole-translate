import { factorTreePaths, isPrime, parseFactorizationInteger } from "./worksheet";

export type FactorizationFeedbackStatus = "correct" | "partial" | "wrong" | "unanswered";
export type FactorizationFieldFeedback = { status: FactorizationFeedbackStatus; reason?: "duplicate" | "incomplete" | "product" | "split" | "upstream"; number?: number };

/** Presentation feedback only. Scores continue to come from gradeFactorizationTask. */
export function factorPairFeedback(number: number, pairs: { left: string; right: string }[]): FactorizationFieldFeedback[] {
  const used = new Set<string>();
  return pairs.map(pair => {
    if (!pair.left.trim() && !pair.right.trim()) return { status: "unanswered" };
    if (!pair.left.trim() || !pair.right.trim()) return { status: "unanswered", reason: "incomplete" };
    const left = parseFactorizationInteger(pair.left), right = parseFactorizationInteger(pair.right);
    if (left === null || right === null || left * right !== number) return { status: "wrong", reason: "product", number };
    const key = [Math.min(left, right), Math.max(left, right)].join(":");
    if (used.has(key)) return { status: "wrong", reason: "duplicate" };
    used.add(key);
    return { status: "correct" };
  });
}

export function factorTreeFeedback(number: number, nodes: Record<string, string>): Record<string, FactorizationFieldFeedback> {
  const paths = factorTreePaths(nodes), feedback: Record<string, FactorizationFieldFeedback> = {};
  const validPath = new Map<string, boolean>([["r", true]]);
  for (const path of paths.filter(path => path !== "r")) {
    const parent = path.slice(0, -1), parentNumber = parent === "r" ? number : parseFactorizationInteger(nodes[parent]);
    const left = parseFactorizationInteger(nodes[parent + "0"]), right = parseFactorizationInteger(nodes[parent + "1"]);
    const localValid = parentNumber !== null && left !== null && right !== null && left > 1 && right > 1 && left * right === parentNumber;
    const ancestorsValid = validPath.get(parent) === true;
    validPath.set(path, ancestorsValid && localValid);
    const value = parseFactorizationInteger(nodes[path]);
    if (!(nodes[path] ?? "").trim()) feedback[path] = { status: "unanswered" };
    else if (value === null || value < 2) feedback[path] = { status: "wrong", reason: "product", number: parentNumber ?? undefined };
    else if (parentNumber === null) feedback[path] = { status: "partial", reason: "upstream" };
    else if (!localValid) feedback[path] = { status: left === null || right === null ? "partial" : "wrong", reason: "product", number: parentNumber ?? undefined };
    else if (!ancestorsValid) feedback[path] = { status: "partial", reason: "upstream" };
    else if (!paths.includes(path + "0") && !isPrime(value)) feedback[path] = { status: "partial", reason: "split" };
    else feedback[path] = { status: "correct" };
  }
  return feedback;
}
