"use client";

import { useEffect, useId, useRef, type CSSProperties, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { getPowersCopy, gradePowersTask, gradePowersWorksheet, parsePower, powersResultExponent, powersTaskAnswer, powersTaskHint, powersTaskPrompt, readPowersAnswer, type PowersAnswer, type PowersWorksheet } from "@/lib/math/powers/worksheet";
import { powersPageCapacity, powersPrintPages } from "@/lib/math/powers/printLayout";
import "../length/length.css";
import "./powers.css";

export default function PowersWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: { worksheet: PowersWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: PowersAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number }) {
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
  const common = getMeasurementCopy(worksheet.language), copy = getPowersCopy(worksheet.language), grade = gradePowersWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? powersPrintPages(worksheet.tasks, worksheet.settings) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  const capacity = powersPageCapacity(worksheet.settings);
  const rowHeight = (count: number, height: number) => `${(height - (Math.ceil(count / 2) - 1) * 2) / Math.ceil(count / 2)}mm`;
  const printStyle = { "--powers-first-row": rowHeight(capacity.first, 210), "--powers-next-row": rowHeight(capacity.following, 252) } as CSSProperties;
  return <div ref={printRef} style={printMode ? printStyle : undefined} className={`length-sheet powers-sheet${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards powers-summary-cards">{[[common.correct, grade.correctAuto], [copy.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks powers-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1, label = `${common.task} ${number}`, rawAnswer = readPowersAnswer(printMode ? null : answersByTaskId[task.id]), result = gradePowersTask(task, answersByTaskId[task.id]);
        const powerTask = task.type === "write_power" || task.type === "power_rules";
        const parsed = powerTask && !rawAnswer.base.trim() && !rawAnswer.exponent.trim() ? parsePower(rawAnswer.value) : null;
        const answer = parsed ? { ...rawAnswer, ...parsed } : rawAnswer;
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partial : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const expectedExponent = powersResultExponent(task);
        // Reuse the canonical checker to assess each field, without changing the task score.
        const fieldCorrect = {
          base: showFeedback && powerTask && gradePowersTask(task, { base: answer.base, exponent: String(expectedExponent) }).isCorrect,
          exponent: showFeedback && powerTask && gradePowersTask(task, { base: String(task.base), exponent: answer.exponent }).isCorrect,
        };
        const fieldStatus = (field: "base" | "exponent") => !answer[field].trim() ? "unanswered" : fieldCorrect[field] ? "correct" : "wrong";
        const change = (next: Partial<PowersAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        return <div className={"length-task powers-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="powers-heading"><span className="length-number">{number}</span><strong><MathText text={powersTaskPrompt(task, worksheet.language)} /></strong></div>
          {worksheet.settings.showSupport ? <p className="powers-hint"><MathText text={powersTaskHint(task, worksheet.language)} /></p> : null}
          <div className="powers-answer">{powerTask ? <><span>{copy.answer}:</span><div className="powers-power-answer">
            {printMode ? <><span className="powers-base-blank" /><span className="powers-exponent-blank" /></> : <>
              {(["base", "exponent"] as const).map(field => <label key={field} className={`powers-${field}-field`} data-field-status={showFeedback ? fieldStatus(field) : undefined}><span>{copy[field]}</span><input type="text" inputMode="numeric" autoComplete="off" maxLength={12} aria-label={`${label}: ${copy[field]}`} aria-invalid={showFeedback && fieldStatus(field) === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-" + field : undefined} value={answer[field]} readOnly={readOnly} onChange={event => change({ [field]: event.target.value })} />{showFeedback ? <small id={descriptionId + "-" + field}>{fieldStatus(field) === "correct" ? common.correct : <>{fieldStatus(field) === "unanswered" ? common.unanswered : common.wrong}<br />{common.correctAnswer}: {field === "base" ? task.base : expectedExponent}</>}</small> : null}</label>)}
            </>}
          </div></> : printMode ? <><span>{copy.answer}:</span><span className="powers-answer-space" /></> : <label className="powers-value-field">{copy.answer}<input type="text" inputMode={task.type === "evaluate" ? "numeric" : "text"} autoComplete="off" maxLength={240} aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} data-field-status={showFeedback ? status : undefined} value={answer.value} readOnly={readOnly} onChange={event => change({ value: event.target.value })} /></label>}</div>
          {powerTask && !printMode && answer.value.trim() && !answer.base.trim() && !answer.exponent.trim() ? <p className="powers-original-answer">{copy.answer}: {answer.value}</p> : null}
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "powers-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: {powersTaskAnswer(task)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key powers-key"><h2>{common.answerKey}</h2>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}.</strong> {powersTaskAnswer(task)}</div>)}</section> : null}
  </div>;
}
