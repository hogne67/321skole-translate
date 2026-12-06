"use client";
import { useEffect, useId, useRef, type Ref } from "react";
import { ANGLE_CLASSES, anglesAnswerText, anglesSolution, anglesTaskHint, anglesTaskPrompt, getAnglesCopy, gradeAnglesTask, gradeAnglesWorksheet, parseAngle, readAnglesAnswer, type AnglesAnswer, type AnglesWorksheet } from "@/lib/math/angles/worksheet";
import { anglesPrintPages } from "@/lib/math/angles/printLayout";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import MathText from "../MathTextSupport";
import AngleDiagram, { MissingAngleDiagram } from "./AngleDiagram";
import "../length/length.css";
import "./angles.css";

export default function AnglesWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  worksheet: AnglesWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, answer: AnglesAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number;
}) {
  const summaryRef = useRef<HTMLElement>(null), handled = useRef(0), feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handled.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || handled.current === feedbackRequest || !summaryRef.current) return;
    handled.current = feedbackRequest; summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const c = getAnglesCopy(worksheet.language), common = getMeasurementCopy(worksheet.language), grade = gradeAnglesWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? anglesPrintPages(worksheet.tasks, worksheet.settings.taskType) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet angles-sheet${printMode ? " length-paper" : ""}${worksheet.settings.taskType === "classify" ? " angles-compact" : worksheet.settings.taskType === "missing" ? " angles-missing" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page angles-page" key={startIndex}>
      {page === 0 ? <><div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40} /><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="angles-note">{c.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary"><h3>{common.autoSummaryTitle}</h3><p>{common.correct}: {grade.correctAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p><div className="length-summary-cards">{[[common.correct, grade.correctAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, `${grade.percentAuto}%`]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks angles-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, label = `${common.task} ${number}`, answer = readAnglesAnswer(printMode ? undefined : answersByTaskId[task.id]), result = gradeAnglesTask(task, answersByTaskId[task.id]);
        const feedback = showAutoCheck && !printMode, status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : "wrong", statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : common.wrong;
        const id = `${feedbackId}-${number}`, wrong = feedback && !!answer.value.trim() && !result.isCorrect;
        const change = (next: Partial<AnglesAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const selected = parseAngle(answer.value);
        return <div key={task.id} className={`length-task angles-task${feedback ? ` length-marked length-status-${status}` : ""}`} data-task-type={task.type} data-answer-status={feedback ? status : undefined} role="group" aria-label={label + (feedback ? ` — ${statusLabel}` : "")} aria-describedby={feedback ? `${id}-feedback` : undefined}>
          <div className="angles-heading"><span className="length-number">{number}</span><strong><MathText text={anglesTaskPrompt(task, worksheet.language)} /></strong></div>
          {task.type === "missing" ? <MissingAngleDiagram task={task} language={worksheet.language} /> : <AngleDiagram task={task} language={worksheet.language} angle={task.type === "draw" ? selected : task.angle} protractor={task.type === "read" || task.type === "draw" && !printMode && worksheet.settings.showSupport && task.angle < 180} showSupport={worksheet.settings.showSupport} onAngleChange={task.type === "draw" && !printMode && !readOnly ? value => change({ value: String(value) }) : undefined} correctionAngle={task.type === "draw" && wrong ? task.angle : undefined} />}
          {worksheet.settings.showSupport && !printMode ? <p className="angles-hint"><MathText text={anglesTaskHint(task, worksheet.language)} /></p> : null}
          {task.type === "draw" ? !printMode ? <div className="angles-drawing-controls"><label htmlFor={`${id}-angle`}>{c.movable}</label><input id={`${id}-angle`} type="range" min={0} max={359} step={1} value={selected ?? 0} disabled={readOnly} aria-label={`${label}: ${c.movable}`} aria-invalid={wrong || undefined} aria-describedby={feedback ? `${id}-feedback` : undefined} onChange={event => change({ value: event.target.value })} /><div><button type="button" disabled={readOnly} aria-label={`${label}: ${c.turnLess}`} onClick={() => change({ value: String(Math.max(0, (selected ?? 0) - 1)) })}>−1°</button><button type="button" disabled={readOnly} aria-label={`${label}: ${c.turnMore}`} onClick={() => change({ value: String(Math.min(359, (selected ?? 0) + 1)) })}>+1°</button></div></div> : null : <div className="angles-answer">{printMode ? <>{task.type === "classify" ? common.answer : task.type === "missing" ? `${c.angle} x` : c.angle}: <span className="length-answer-space" />{task.type !== "classify" ? "°" : null}</> : <><label htmlFor={`${id}-value`}>{task.type === "classify" ? c.choice : c.angle}</label>{task.type === "classify" ? <select id={`${id}-value`} aria-label={`${label}: ${c.choice}`} value={answer.value} disabled={readOnly} aria-invalid={wrong || undefined} aria-describedby={feedback ? `${id}-feedback` : undefined} onChange={event => change({ value: event.target.value })}><option value="">{c.choice}</option>{ANGLE_CLASSES.map(kind => <option key={kind} value={kind}>{c[kind]}</option>)}</select> : <><input id={`${id}-value`} type="text" inputMode="numeric" maxLength={40} autoComplete="off" value={answer.value} readOnly={readOnly} aria-label={`${label}: ${c.angle}`} aria-invalid={wrong || undefined} aria-describedby={feedback ? `${id}-feedback` : undefined} onChange={event => change({ value: event.target.value })} /><span>°</span></>}</>}</div>}
          {printMode ? task.type === "missing" ? <div className="angles-paper-working">{c.working}: <span /></div> : null : <label className="angles-working">{c.working}<textarea rows={2} maxLength={2000} aria-label={`${label}: ${c.working}`} readOnly={readOnly} value={answer.working} onChange={event => change({ working: event.target.value })} /></label>}
          {feedback ? <p id={`${id}-feedback`} className={`length-result ${status === "correct" ? "length-correct" : status === "unanswered" ? "length-unanswered" : "length-wrong"}`}><strong>{statusLabel}</strong>{!result.isCorrect ? <> · {common.correctAnswer}: {anglesAnswerText(task, worksheet.language)}</> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key angles-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}. {anglesAnswerText(task, worksheet.language)}</strong>{task.type === "missing" ? <p>{anglesSolution(task, worksheet.language)}</p> : task.type === "draw" ? <AngleDiagram task={task} language={worksheet.language} /> : null}</div>)}</div></section> : null}
  </div>;
}
