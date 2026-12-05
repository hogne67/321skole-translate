"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { formatScaleNumber, getScaleCopy, gradeScaleTask, gradeScaleWorksheet, readScaleAnswer, scaleAnswerText, SCALE_UNITS, scaleSolution, scaleTaskHint, scaleTaskPrompt, type ScaleAnswer, type ScaleWorksheet } from "@/lib/math/scale/worksheet";
import { scalePrintPages } from "@/lib/math/scale/printLayout";
import ScaleFigure from "./ScaleFigure";
import MathText from "../MathTextSupport";
import "../length/length.css";
import "./scale.css";

export default function ScaleWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: ScaleWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: ScaleAnswer) => void;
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
  const common = getMeasurementCopy(worksheet.language), copy = getScaleCopy(worksheet.language);
  const grade = gradeScaleWorksheet(worksheet, answersByTaskId), pages = printMode ? scalePrintPages(worksheet.tasks, worksheet.settings.showSupport) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet scale-sheet${printMode ? " length-paper" : ""}${worksheet.settings.showSupport ? " scale-with-support" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={startIndex}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40} /><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="scale-note">{copy.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partialCount}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards scale-summary-cards">{[[common.correct, grade.correctAuto], [copy.partialCount, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks scale-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, label = `${common.task} ${number}`, answer = readScaleAnswer(printMode ? undefined : answersByTaskId[task.id]);
        const result = gradeScaleTask(task, answersByTaskId[task.id]), change = (next: Partial<ScaleAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partialCount : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const valueStatus = !answer.value.trim() ? "unanswered" : result.valueCorrect ? "correct" : "wrong";
        const unitStatus = !answer.unit.trim() ? "unanswered" : result.formatCorrect ? "correct" : "wrong";
        const ratioStatus = (field: "ratioLeft" | "ratioRight") => {
          if (!answer[field].trim()) return "unanswered";
          if (result.isPartial) return "partial";
          // Compare with the canonical checker; equivalent unsimplified ratios stay partial above.
          const isolated = { ratioLeft: result.correctAnswer.ratioLeft, ratioRight: result.correctAnswer.ratioRight, [field]: answer[field] };
          return gradeScaleTask(task, isolated).isCorrect ? "correct" : "wrong";
        };
        return <div className={"length-task scale-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="scale-heading"><span className="length-number">{number}</span><strong><MathText text={scaleTaskPrompt(task, worksheet.language)} /></strong></div>
          <ScaleFigure task={task} language={worksheet.language} />
          {worksheet.settings.showSupport ? <p className="scale-hint"><MathText text={scaleTaskHint(task, worksheet.language)} /></p> : null}
          <div className="scale-working">{printMode ? <><span>{copy.working}:</span><div className="scale-lines" /></> : <label>{copy.working}<textarea rows={2} maxLength={2000} aria-label={`${label}: ${copy.working}`} readOnly={readOnly} value={answer.working} onChange={event => change({ working: event.target.value })} /></label>}</div>
          <div className="scale-answer">{printMode ? <><span>{copy.answer}:</span>{task.type === "find_scale" ? <span className="scale-print-ratio"><span /> : <span /></span> : <span className="scale-blank" />}</> : <>
            {task.type === "find_scale" ? <div className="scale-ratio-input"><span>{copy.ratio}</span><div>
              {(["ratioLeft", "ratioRight"] as const).map((field, index) => <div className="scale-ratio-part" key={field}>{index ? <span aria-hidden="true">:</span> : null}<label data-field-status={showFeedback ? ratioStatus(field) : undefined}>{field === "ratioLeft" ? copy.drawing : copy.reality}<input type="text" inputMode="decimal" maxLength={40} autoComplete="off" aria-label={`${label}: ${field === "ratioLeft" ? copy.drawing : copy.reality}`} aria-invalid={showFeedback && ratioStatus(field) === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-" + field : undefined} readOnly={readOnly} value={answer[field]} onChange={event => change({ [field]: event.target.value })} />{showFeedback ? <small id={descriptionId + "-" + field}>{ratioStatus(field) === "correct" ? common.correct : <>{ratioStatus(field) === "partial" ? copy.partialCount : ratioStatus(field) === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {result.correctAnswer[field]}</>}</small> : null}</label></div>)}
            </div></div> : <>
              <label data-field-status={showFeedback ? valueStatus : undefined}>{copy.answer}<input type="text" inputMode="decimal" maxLength={40} autoComplete="off" aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && valueStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-value" : undefined} readOnly={readOnly} value={answer.value} onChange={event => change({ value: event.target.value })} />{showFeedback ? <small id={descriptionId + "-value"}>{valueStatus === "correct" ? common.correct : <>{valueStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {formatScaleNumber(Number(result.correctAnswer.value), worksheet.language)}</>}</small> : null}</label>
              <label data-field-status={showFeedback ? unitStatus : undefined}>{copy.unit}<select disabled={readOnly} aria-label={`${label}: ${copy.unit}`} aria-invalid={showFeedback && unitStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-unit" : undefined} value={answer.unit} onChange={event => change({ unit: event.target.value })}><option value="">{copy.chooseUnit}</option>{SCALE_UNITS.map(unit => <option key={unit} value={unit}>{unit}</option>)}</select>{showFeedback ? <small id={descriptionId + "-unit"}>{unitStatus === "correct" ? common.correct : <>{unitStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {result.correctAnswer.unit}</>}</small> : null}</label>
            </>}
          </>}</div>
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "scale-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{result.isPartial ? <span> · {task.type === "find_scale" ? copy.ratioPartial : copy.partial}</span> : null}{!result.isCorrect ? <span> · {common.correctAnswer}: {scaleAnswerText(task, worksheet.language)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key scale-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}. {scaleAnswerText(task, worksheet.language)}</strong><p>{scaleSolution(task, worksheet.language)}</p></div>)}</div></section> : null}
  </div>;
}
