"use client";
import { useId, type PointerEvent } from "react";
import { getAnglesCopy, type AnglesTask } from "@/lib/math/angles/worksheet";

function point(degrees: number, radius: number) {
  const a = degrees * Math.PI / 180;
  // Stable SVG attributes across server and browser trigonometric implementations.
  return [Number((140 + Math.cos(a) * radius).toFixed(2)), Number((120 - Math.sin(a) * radius).toFixed(2))];
}
function arc(start: number, sweep: number, radius: number) {
  const count = Math.max(2, Math.ceil(Math.abs(sweep) / 3));
  return Array.from({ length: count + 1 }, (_, i) => { const [x, y] = point(start + sweep * i / count, radius); return `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`; }).join(" ");
}
export default function AngleDiagram({ task, language, angle = task.angle, protractor = false, showSupport = false, onAngleChange, correctionAngle }: {
  task: AnglesTask; language: string; angle?: number | null; protractor?: boolean; showSupport?: boolean; onAngleChange?: (angle: number) => void; correctionAngle?: number;
}) {
  const id = useId(), c = getAnglesCopy(language), direction = task.clockwise ? -1 : 1;
  const [bx, by] = point(task.rotation, 103), [ex, ey] = point(task.rotation + direction * (angle ?? 0), 103);
  function choose(event: PointerEvent<SVGSVGElement>) {
    if (!onAngleChange) return;
    const bounds = event.currentTarget.getBoundingClientRect(), scale = Math.min(bounds.width / 280, bounds.height / 240);
    const dx = (event.clientX - bounds.left - bounds.width / 2) / scale, dy = -(event.clientY - bounds.top - bounds.height / 2) / scale;
    if (Math.hypot(dx, dy) < 10) return;
    const degrees = (direction * (Math.atan2(dy, dx) * 180 / Math.PI - task.rotation) % 360 + 360) % 360;
    onAngleChange(Math.min(359, Math.round(degrees)));
  }
  return <svg className={`angles-diagram${onAngleChange ? " angles-interactive" : ""}`} viewBox="0 0 280 240" role="img" aria-labelledby={`${id}-title`}
    onPointerDown={onAngleChange ? event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); choose(event); } : undefined}
    onPointerMove={onAngleChange ? event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) choose(event); } : undefined}
    onPointerUp={onAngleChange ? event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); } : undefined}>
    <title id={`${id}-title`}>{task.type === "draw" ? c.drawing : protractor ? c.protractor : c.diagram}</title>
    <defs><marker id={`${id}-arrow`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8" fill="#0f766e" /></marker></defs>
    {protractor ? <g className="angles-protractor" aria-hidden="true">
      <path d={arc(task.rotation, direction * 180, 100)} fill="#f8fafc" stroke="#94a3b8" />
      {Array.from({ length: 181 }, (_, a) => { const [x, y] = point(task.rotation + direction * a, 100), [u, v] = point(task.rotation + direction * a, a % 10 === 0 ? 89 : a % 5 === 0 ? 93 : 97); return <line key={a} x1={x} y1={y} x2={u} y2={v} stroke="#64748b" strokeWidth={a % 10 === 0 ? 1.1 : .6} />; })}
      {Array.from({ length: 13 }, (_, i) => { const a = i * 15, [x, y] = point(task.rotation + direction * a, 112), [u, v] = point(task.rotation + direction * a, 80); return <g key={a}><text x={x} y={y} dominantBaseline="central" textAnchor="middle" fontSize="14">{a}</text>{showSupport ? <text x={u} y={v} dominantBaseline="central" textAnchor="middle" fontSize="11" fill="#64748b">{180 - a}</text> : null}</g>; })}
    </g> : null}
    {angle !== null && angle > 0 ? <><path d={`${arc(task.rotation, direction * angle, 29)} L140,120Z`} fill="#ccfbf1" stroke="none" /><path d={arc(task.rotation, direction * angle, 35)} fill="none" stroke="#0f766e" strokeWidth="1.6" markerEnd={`url(#${id}-arrow)`} /></> : null}
    <line data-ray="fixed" x1="140" y1="120" x2={bx} y2={by} stroke="#334155" strokeWidth="3"><title>{c.fixedRay}</title></line>
    {angle !== null ? <line data-ray="answer" x1="140" y1="120" x2={ex} y2={ey} stroke="#0f766e" strokeWidth="3" /> : null}
    {correctionAngle !== undefined ? (() => { const [x, y] = point(task.rotation + direction * correctionAngle, 103); return <line className="angles-correction" x1="140" y1="120" x2={x} y2={y} stroke="#047857" strokeWidth="2.5" strokeDasharray="5 4" />; })() : null}
    <circle cx="140" cy="120" r="3" fill="#334155" />
    {task.type === "draw" && !protractor ? <circle cx="140" cy="120" r="103" fill="none" stroke="#cbd5e1" strokeDasharray="3 5" /> : null}
  </svg>;
}

export function MissingAngleDiagram({ task, language }: { task: AnglesTask; language: string }) {
  const c = getAnglesCopy(language), labels = [...task.given.map(n => `${n}°`), "x"];
  if (task.relation === "triangle" || task.relation === "quadrilateral") {
    const triangle = task.relation === "triangle", positions = triangle ? [[82, 164], [195, 164], [138, 77]] : [[79, 158], [194, 158], [182, 79], [96, 68]];
    return <figure className="angles-polygon"><svg className="angles-diagram" viewBox="0 0 280 240" role="img" aria-label={`${c.diagram}. ${c.notToScale}`}><polygon points={triangle ? "45,190 235,190 135,35" : "45,190 235,190 215,50 65,30"} fill="#f0fdfa" stroke="#334155" strokeWidth="2" />{positions.map(([x, y], i) => <text key={i} x={x} y={y} textAnchor="middle" fontSize="17">{labels[i]}</text>)}</svg><figcaption>{c.notToScale}</figcaption></figure>;
  }
  const values = [...task.given, task.angle]; let start = 0;
  return <svg className="angles-diagram" viewBox="0 0 280 240" role="img" aria-label={c.diagram}>{values.map((value, i) => {
    const begin = start, [bx, by] = point(begin, 100), [tx, ty] = point(begin + value / 2, 68); start += value;
    return <g key={i}><path d={`${arc(begin, value, 37)} L140,120Z`} fill={i === values.length - 1 ? "#ccfbf1" : "#eff6ff"} stroke="#64748b" /><line x1="140" y1="120" x2={bx} y2={by} stroke="#334155" strokeWidth="2" /><text x={tx} y={ty} dominantBaseline="central" textAnchor="middle" fontSize="16">{labels[i]}</text></g>;
  })}{task.relation === "straight" ? <line x1="140" y1="120" x2="40" y2="120" stroke="#334155" strokeWidth="2" /> : null}<circle cx="140" cy="120" r="3" fill="#334155" /></svg>;
}
