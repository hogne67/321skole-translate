"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { formatNumberLineValue, getNumberLineCopy, gradeNumberLineTask, gradeNumberLineWorksheet, numberLinePrompt, numberLineValue, readNumberLineAnswer, type NumberLineAnswer, type NumberLineWorksheet } from "@/lib/math/number-line/worksheet";
import { numberLinePrintPages } from "@/lib/math/number-line/printLayout";
import NumberLineDiagram from "./NumberLineDiagram";
import NumberLineAnswerInput, { NumberLineText } from "./NumberLineAnswerInput";
import "../length/length.css";
import "./numberLine.css";

export default function NumberLineWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: NumberLineWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: string | NumberLineAnswer) => void;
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
    summaryRef.current.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const common = getMeasurementCopy(worksheet.language), copy = getNumberLineCopy(worksheet.language);
  const grade = gradeNumberLineWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? numberLinePrintPages(worksheet.tasks) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet number-line-sheet${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards">{[[common.correct, grade.correctAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks number-line-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1;
        const answer = readNumberLineAnswer(answersByTaskId[task.id]);
        const result = gradeNumberLineTask(task, answersByTaskId[task.id]), prompt = numberLinePrompt(task, worksheet.settings, worksheet.language);
        const expected = formatNumberLineValue(numberLineValue(task), worksheet.settings.form, worksheet.language);
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const inputId = feedbackId + "-answer-" + number;
        return <div className={"length-task number-line-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={common.task + " " + number + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} data-task-type={task.type} key={task.id}>
          <div className="number-line-heading"><span className="length-number">{number}</span><span className="number-line-prompt"><MathText text={prompt}><NumberLineText text={prompt} language={worksheet.language} /></MathText></span>
            {printMode && task.type !== "place" ? <div className="number-line-answer number-line-paper-answer">{common.answer}: {worksheet.settings.form === "fractions" ? <span className="number-line-paper-fraction"><span /><span /></span> : <span className="length-answer-space" />}</div> : null}
          </div>
          <NumberLineDiagram task={task} settings={worksheet.settings} language={worksheet.language} answer={printMode ? undefined : answer}
            correctionLabel={showFeedback && !result.isCorrect && task.type === "place" ? `${common.correctAnswer}: ${expected}` : undefined}
            onSelect={!printMode && !readOnly && task.type === "place" ? value => onAnswerChange?.(task.id, worksheet.settings.form === "fractions" ? { ...answer, value } : value) : undefined} />
          {!printMode ? <div className="number-line-answer">{worksheet.settings.form === "fractions" ? <NumberLineAnswerInput answer={answer} language={worksheet.language} label={`${common.task} ${number}: ${common.answer}`} readOnly={readOnly} invalid={showFeedback && result.isAnswered && !result.isCorrect} describedBy={showFeedback ? descriptionId : undefined} onChange={value => onAnswerChange?.(task.id, value)} /> : <><label htmlFor={inputId}>{common.answer}:</label><input id={inputId} type="text" autoComplete="off" inputMode="text" maxLength={40}
            aria-label={`${common.task} ${number}: ${common.answer}`} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} value={answer.value} readOnly={readOnly} onChange={event => onAnswerChange?.(task.id, event.target.value)} /></>}
            {task.type === "place" && !readOnly ? <small>{copy.selectMark}</small> : null}</div> : null}
          {showFeedback ? <p id={descriptionId} className={`length-result ${result.isCorrect ? "length-correct" : result.isAnswered ? "length-wrong" : "length-unanswered"}`}><strong>{statusLabel}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: <NumberLineText text={expected} language={worksheet.language} /></span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key number-line-key"><h2>{common.answerKey}</h2><p className="number-line-key-note">{copy.positionKey}</p><div>{worksheet.tasks.map((task, index) => <p key={task.id}><small>{index + 1}.</small> <NumberLineText text={formatNumberLineValue(numberLineValue(task), worksheet.settings.form, worksheet.language)} language={worksheet.language} /> ({copy.mark} {task.targetIndex})</p>)}</div></section> : null}
  </div>;
}
