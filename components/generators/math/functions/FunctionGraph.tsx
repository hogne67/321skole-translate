"use client";
import { useId, useState } from "react";
import { evaluateFunction, formatFunctionNumber, getFunctionsCopy, parseFunctionNumber, type FunctionsTask } from "@/lib/math/functions/worksheet";

export function graphScale(task: FunctionsTask) {
  const minX = Math.min(0, ...task.xs) - 1, maxX = Math.max(1, ...task.xs) + 1;
  const ys = task.xs.map(x => evaluateFunction(task, x));
  const low = Math.min(0, ...ys) - 1, high = Math.max(1, ...ys) + 1;
  const step = [0.5, 1, 2, 5, 10, 20, 50].find(n => (high - low) / n <= 10) ?? 100;
  return { minX, maxX, minY: Math.floor(low / step) * step, maxY: Math.ceil(high / step) * step, step };
}
export default function FunctionGraph({ task, language, values = [], solution = false, correction = false, onChange }: {
  task: FunctionsTask; language: string; values?: string[]; solution?: boolean; correction?: boolean; onChange?: (index: number, value: string) => void;
}) {
  const c = getFunctionsCopy(language), clip = useId().replace(/:/g, ""), [selected, setSelected] = useState(0);
  const s = graphScale(task), left = 38, top = 12, width = 238, height = 158;
  const px = (x: number) => Number((left + (x - s.minX) / (s.maxX - s.minX) * width).toFixed(2));
  const py = (y: number) => Number((top + (s.maxY - y) / (s.maxY - s.minY) * height).toFixed(2));
  const xs = Array.from({ length: s.maxX - s.minX + 1 }, (_, i) => s.minX + i);
  const ys = Array.from({ length: Math.round((s.maxY - s.minY) / s.step) + 1 }, (_, i) => s.minY + i * s.step);
  const points = task.xs.map((x, i) => ({ x, y: solution || !task.plot ? evaluateFunction(task, x) : parseFunctionNumber(values[i] ?? ""), i }));
  const visible = points.filter((p): p is { x: number; y: number; i: number } => p.y !== null);
  return <div className="functions-graph-wrap">
    <svg viewBox="0 0 300 200" className={"functions-graph" + (onChange ? " functions-interactive" : "")} role="img" aria-label={c.graphLabel} aria-describedby={clip + "-desc"}
      onPointerDown={onChange ? event => {
        const svg = event.currentTarget, matrix = svg.getScreenCTM();
        if (!matrix) return;
        const point = svg.createSVGPoint(); point.x = event.clientX; point.y = event.clientY;
        const local = point.matrixTransform(matrix.inverse());
        if (local.x < left || local.x > left + width || local.y < top || local.y > top + height) return;
        const y = s.maxY - (local.y - top) / height * (s.maxY - s.minY);
        onChange(selected, String(Math.round(y * 2) / 2));
      } : undefined}>
      <desc id={clip + "-desc"}>{c.graphDescription}</desc>
      <defs><clipPath id={clip}><rect x={left} y={top} width={width} height={height} /></clipPath></defs>
      {xs.map(x => <g key={x}><line x1={px(x)} x2={px(x)} y1={top} y2={top + height} stroke={x === 0 ? "#334155" : "#cbd5e1"} strokeWidth={x === 0 ? 1.5 : .6} /><text x={px(x)} y={top + height + 14} textAnchor="middle" fontSize="9">{formatFunctionNumber(x, language)}</text></g>)}
      {ys.map(y => <g key={y}><line x1={left} x2={left + width} y1={py(y)} y2={py(y)} stroke={y === 0 ? "#334155" : "#cbd5e1"} strokeWidth={y === 0 ? 1.5 : .6} /><text x={left - 5} y={py(y) + 3} textAnchor="end" fontSize="9">{formatFunctionNumber(y, language)}</text></g>)}
      <text x="287" y={py(0) - 4} fontSize="12">x</text><text x={px(0) + 5} y="10" fontSize="12">y</text>
      <g clipPath={"url(#" + clip + ")"}>
        {!task.plot || solution ? <line data-graph-line="given" x1={px(s.minX)} y1={py(evaluateFunction(task, s.minX))} x2={px(s.maxX)} y2={py(evaluateFunction(task, s.maxX))} stroke="#0f766e" strokeWidth="2" /> : visible.length > 1 ? <polyline data-graph-line="student" points={visible.map(p => px(p.x) + "," + py(p.y)).join(" ")} fill="none" stroke="#2563eb" strokeWidth="2" /> : null}
        {correction && task.plot ? <line data-graph-line="correction" x1={px(s.minX)} y1={py(evaluateFunction(task, s.minX))} x2={px(s.maxX)} y2={py(evaluateFunction(task, s.maxX))} stroke="#047857" strokeWidth="2" strokeDasharray="5 3" /> : null}
        {visible.map(p => <g key={p.i}><circle data-point={p.i} cx={px(p.x)} cy={py(p.y)} r="3.5" fill={task.plot && !solution ? "#2563eb" : "#0f766e"} /><text x={px(p.x) + 5} y={py(p.y) - 6} fontSize="10">{String.fromCharCode(65 + p.i)}</text></g>)}
      </g>
    </svg>
    {onChange ? <fieldset className="functions-point-picker"><legend>{c.choosePoint}</legend>{task.xs.map((x, i) => <button type="button" key={i} aria-pressed={selected === i} onClick={() => setSelected(i)}>{String.fromCharCode(65 + i)} (x = {formatFunctionNumber(x, language)})</button>)}</fieldset> : null}
  </div>;
}
