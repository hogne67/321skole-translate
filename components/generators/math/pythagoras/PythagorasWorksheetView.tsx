"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { formatPythagorasNumber, getPythagorasCopy, gradePythagorasTask, gradePythagorasWorksheet, readPythagorasAnswer, pythagorasAnswerText, PYTHAGORAS_UNITS, pythagorasSolution, pythagorasTaskHint, pythagorasTaskPrompt, type PythagorasAnswer, type PythagorasWorksheet } from "@/lib/math/pythagoras/worksheet";
import { pythagorasPrintPages } from "@/lib/math/pythagoras/printLayout";
import PythagorasFigure from "./PythagorasFigure";
import MathText from "../MathTextSupport";
import "../length/length.css";
import "./pythagoras.css";

export default function PythagorasWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: PythagorasWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: PythagorasAnswer) => void;
  readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>;
}) {
  const summaryRef = useRef<HTMLElement>(null);
  const handledRequest = useRef(0);
  const feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handledRequest.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || feedbackRequest === handledRequest.current || !summaryRef.current) return;
    handledRequest.current = feedbackRequest;
    summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const common = getMeasurementCopy(worksheet.language), copy = getPythagorasCopy(worksheet.language);
  const grade = gradePythagorasWorksheet(worksheet, answersByTaskId), pages = printMode ? pythagorasPrintPages(worksheet.tasks, worksheet.settings.showSupport) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet pythagoras-sheet${printMode ? " length-paper" : ""}${worksheet.settings.showSupport ? " pythagoras-with-support" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={startIndex}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40} /><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="pythagoras-note">{copy.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partialCount}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards pythagoras-summary-cards">{[[common.correct, grade.correctAuto], [copy.partialCount, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks pythagoras-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, label = `${common.task} ${number}`, answer = readPythagorasAnswer(printMode ? undefined : answersByTaskId[task.id]);
        const result = gradePythagorasTask(task, answersByTaskId[task.id]), change = (next: Partial<PythagorasAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partialCount : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const valueStatus = !answer.value.trim() ? "unanswered" : result.valueCorrect ? "correct" : "wrong";
        const unitStatus = !answer.unit.trim() ? "unanswered" : result.unitCorrect ? "correct" : "wrong";
        const expectedValue = task.type === "check_triangle" ? pythagorasAnswerText(task, worksheet.language) : formatPythagorasNumber(Number(result.correctAnswer.value), worksheet.language);
        return <div className={"length-task pythagoras-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="pythagoras-heading"><span className="length-number">{number}</span><strong><MathText text={pythagorasTaskPrompt(task, worksheet.language)} /></strong></div>
          <PythagorasFigure task={task} language={worksheet.language} />
          {worksheet.settings.showSupport ? <p className="pythagoras-hint"><MathText text={pythagorasTaskHint(task, worksheet.language)} /></p> : null}
          <div className="pythagoras-working">{printMode ? <><span>{copy.working}:</span><div className="pythagoras-lines" /></> : <label>{copy.working}<textarea rows={2} maxLength={2000} aria-label={`${label}: ${copy.working}`} readOnly={readOnly} value={answer.working} onChange={event => change({ working: event.target.value })} /></label>}</div>
          <div className="pythagoras-answer">{printMode ? <><span>{copy.answer}:</span><span className="pythagoras-blank" /></> : <>
            <label data-field-status={showFeedback ? valueStatus : undefined}>{copy.answer}{task.type === "check_triangle" ? <select disabled={readOnly} aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && valueStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-value" : undefined} value={answer.value} onChange={event => change({ value: event.target.value, unit: "" })}><option value="">{copy.choose}</option><option value="yes">{copy.yes}</option><option value="no">{copy.no}</option></select> : <input type="text" inputMode="decimal" maxLength={40} autoComplete="off" aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && valueStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-value" : undefined} readOnly={readOnly} value={answer.value} onChange={event => change({ value: event.target.value })} />}{showFeedback ? <small id={descriptionId + "-value"}>{valueStatus === "correct" ? common.correct : <>{valueStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {expectedValue}</>}</small> : null}</label>
            {task.type !== "check_triangle" ? <label data-field-status={showFeedback ? unitStatus : undefined}>{copy.unit}<select disabled={readOnly} aria-label={`${label}: ${copy.unit}`} aria-invalid={showFeedback && unitStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-unit" : undefined} value={answer.unit} onChange={event => change({ unit: event.target.value })}><option value="">{copy.chooseUnit}</option>{PYTHAGORAS_UNITS.map(unit => <option key={unit} value={unit}>{unit}</option>)}</select>{showFeedback ? <small id={descriptionId + "-unit"}>{unitStatus === "correct" ? common.correct : <>{unitStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {task.unit}</>}</small> : null}</label> : null}
          </>}</div>
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "pythagoras-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{result.isPartial ? <span> · {copy.partial}</span> : null}{!result.isCorrect ? <span> · {common.correctAnswer}: {pythagorasAnswerText(task, worksheet.language)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key pythagoras-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}. {pythagorasAnswerText(task, worksheet.language)}</strong><p>{pythagorasSolution(task, worksheet.language)}</p></div>)}</div></section> : null}
  </div>;
}
