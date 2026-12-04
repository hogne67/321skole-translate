"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import MathText from "../MathTextSupport";
import { measurementPrintPages } from "@/lib/math/measurement/printLayout";
import { formatMeasurement, getMeasurementCopy, gradeMeasurementTask, gradeMeasurementWorksheet, type MeasurementWorksheet } from "@/lib/math/measurement/worksheet";
import "./length.css";

export default function LengthWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean;
  feedbackRequest?: number;
  worksheet: MeasurementWorksheet;
  answersByTaskId?: Record<string, unknown>;
  onAnswerChange?: (id: string, value: string) => void;
  readOnly?: boolean;
  showAutoCheck?: boolean;
  printMode?: boolean;
  printRef?: Ref<HTMLDivElement>;
}) {
  const summaryRef = useRef<HTMLElement>(null);
  const handledRequest = useRef(0);
  const feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handledRequest.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || feedbackRequest === handledRequest.current || !summaryRef.current) return;
    handledRequest.current = feedbackRequest;
    summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const copy = getMeasurementCopy(worksheet.language);
  const grade = gradeMeasurementWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? measurementPrintPages(worksheet.tasks) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={startIndex}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{copy.worksheet}</span></div>
        <h2>{worksheet.title}</h2>
        <div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{copy.name}:</span><span>{copy.date}:</span><span>{copy.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={copy.autoSummaryTitle} className="length-summary">
          <h3>{copy.autoSummaryTitle}</h3>
          <p>{copy.correct}: {grade.correctAuto} · {copy.wrong}: {grade.wrongAuto} · {copy.unanswered}: {grade.unansweredAuto} · {copy.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards">{[[copy.correct, grade.correctAuto], [copy.wrong, grade.wrongAuto], [copy.unanswered, grade.unansweredAuto], [copy.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks">
        {tasks.map((task, i) => {
          const result = gradeMeasurementTask(task, answersByTaskId[task.id]);
          const answer = answersByTaskId[task.id];
          const value = typeof answer === "string" || typeof answer === "number" ? String(answer) : "";
          const label = `${copy.task} ${startIndex + i + 1}: ${formatMeasurement(task.quantity, worksheet.language)} ${task.fromUnit} = ${copy.answer} ${task.toUnit}`;
          const showFeedback = showAutoCheck && !printMode;
          const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : "wrong";
          const statusLabel = !result.isAnswered ? copy.unanswered : result.isCorrect ? copy.correct : copy.wrong;
          const descriptionId = feedbackId + "-" + (startIndex + i);
          return <div className={"length-task" + (showFeedback ? " length-marked length-status-" + status : "")} key={task.id} role="group" aria-label={copy.task + " " + (startIndex + i + 1) + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined}>
            <div className="length-equation"><span className="length-number">{startIndex + i + 1}</span><span className="length-source">{formatMeasurement(task.quantity, worksheet.language)} {task.fromUnit}</span><span>=</span>
              <span className="length-answer-group">{printMode ? <span className="length-answer-space" style={{ width: `${Math.max(26, Math.min(40, task.answer.length * 2.5 + 2))}mm` }} aria-label={label} /> : <input type="text" inputMode={worksheet.settings.allowDecimals ? "decimal" : "numeric"} aria-label={label} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} style={{ width: Math.max(88, task.answer.length * 8 + 16) }} value={value} maxLength={24} autoComplete="off" readOnly={readOnly} onChange={e => onAnswerChange?.(task.id, e.target.value)} />}
              <span className="length-unit">{task.toUnit}</span></span>
            </div>
            {showFeedback ? <div id={descriptionId} className={`length-result ${result.isCorrect ? "length-correct" : result.isAnswered ? "length-wrong" : "length-unanswered"}`}><strong>{statusLabel}</strong>{!result.isCorrect ? <span> · {copy.correctAnswer}: {formatMeasurement(result.correctAnswer, worksheet.language)} {task.toUnit}</span> : null}</div> : null}
          </div>;
        })}
      </div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key"><h2>{copy.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <p key={task.id}><small>{i + 1}.</small> {formatMeasurement(task.answer, worksheet.language)} {task.toUnit}</p>)}</div></section> : null}
  </div>;
}
