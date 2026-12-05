"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { clockTaskAnswer, clockTaskPrompt, formatClockTime, getClockCopy, gradeClockTask, gradeClockWorksheet, readClockHandsAnswer, type ClockAnswer, type ClockWorksheet } from "@/lib/math/clock/worksheet";
import { clockPrintPages } from "@/lib/math/clock/printLayout";
import ClockDiagram from "./ClockDiagram";
import "../length/length.css";
import "./clock.css";

export default function ClockWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: ClockWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: ClockAnswer) => void;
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
  const common = getMeasurementCopy(worksheet.language), copy = getClockCopy(worksheet.language), settings = worksheet.settings;
  const grade = gradeClockWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? clockPrintPages(worksheet.tasks) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  const diagram = (time: number) => <ClockDiagram hour={Math.floor(time / 60)} minute={time % 60} showSupport={settings.showSupport} language={worksheet.language} />;
  return <div ref={printRef} className={`length-sheet clock-sheet${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards clock-summary-cards">{[[common.correct, grade.correctAuto], [copy.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks clock-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1, value = answersByTaskId[task.id];
        const answer = typeof value === "string" ? value : "", hands = readClockHandsAnswer(printMode ? undefined : value);
        const result = gradeClockTask(task, value, settings), expected = clockTaskAnswer(task, settings, worksheet.language);
        const label = `${common.task} ${number}`;
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partial : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const inputId = feedbackId + "-answer-" + number;
        const handStatus = (key: "hour" | "minute") => !hands[key].trim() ? "unanswered" : (key === "hour" ? result.hourCorrect : result.minuteCorrect) ? "correct" : "wrong";
        return <div className={"length-task clock-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} data-task-type={task.type} key={task.id}>
          <div className="clock-heading"><span className="length-number">{number}</span><span className="clock-prompt"><MathText text={clockTaskPrompt(task, settings, worksheet.language)} /></span>
            {printMode && task.type !== "draw_hands" ? <div className="clock-answer clock-paper-answer">{common.answer}: <span className="length-answer-space" />{task.type === "elapsed" ? <span>{copy.minutesShort}</span> : null}</div> : null}
          </div>
          {task.type === "elapsed" ? <div className="clock-pair">{([task.startMinutes, task.endMinutes]).map((time, i) => <div key={i}>{diagram(time)}<span>{i === 0 ? copy.start : copy.end} {formatClockTime(time, settings.timeFormat)}</span></div>)}</div>
            : task.type === "read_analog" ? <div className="clock-face">{diagram(task.timeMinutes)}{settings.timeFormat === "24h" ? <small>{task.timeMinutes < 720 ? copy.periodMorning : copy.periodAfternoon}</small> : null}</div>
            : <div className="clock-face"><ClockDiagram hour={/^\d{1,2}$/.test(hands.hour) && Number(hands.hour) >= 1 && Number(hands.hour) <= 12 ? Number(hands.hour) : null} minute={/^\d{1,2}$/.test(hands.minute) && Number(hands.minute) <= 59 ? Number(hands.minute) : null} showSupport={settings.showSupport} language={worksheet.language} /></div>}
          {task.type === "draw_hands" ? !printMode ? <div className="clock-answer clock-hand-controls">{(["hour", "minute"] as const).map(key => <label key={key}>{copy[key === "hour" ? "hourHand" : "minuteHand"]}<select aria-label={`${label}: ${copy[key === "hour" ? "hourHand" : "minuteHand"]}`} data-field-status={showFeedback ? handStatus(key) : undefined} aria-invalid={showFeedback && handStatus(key) === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-" + key : undefined} disabled={readOnly} value={hands[key]} onChange={event => onAnswerChange?.(task.id, { ...hands, [key]: event.target.value })}>
            <option value="">—</option>{Array.from({ length: key === "hour" ? 12 : 60 }, (_, i) => key === "hour" ? i + 1 : i).map(value => <option key={value} value={value}>{String(value).padStart(key === "minute" ? 2 : 1, "0")}</option>)}
          </select></label>)}</div> : null
            : !printMode ? <div className="clock-answer"><label htmlFor={inputId}>{common.answer}:</label><input id={inputId} aria-label={`${label}: ${common.answer}`} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} type="text" inputMode={task.type === "elapsed" ? "numeric" : "text"} maxLength={12} autoComplete="off" value={answer} readOnly={readOnly} onChange={event => onAnswerChange?.(task.id, event.target.value)} />{task.type === "elapsed" ? <span>{copy.minutesShort}</span> : null}</div> : null}
          {showFeedback ? <div className="clock-feedback">
            <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "clock-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? " (50%)" : ""}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: {expected}</span> : null}</p>
            {task.type === "draw_hands" ? (["hour", "minute"] as const).map(key => <p id={descriptionId + "-" + key} data-hand-feedback={key} data-hand-status={handStatus(key)} key={key}>{copy[key === "hour" ? "hourHand" : "minuteHand"]}: {handStatus(key) === "correct" ? common.correct : handStatus(key) === "unanswered" ? common.unanswered : common.wrong}{handStatus(key) !== "correct" ? " · " + common.correctAnswer + ": " + (key === "hour" ? String(Math.floor(task.timeMinutes / 60) % 12 || 12) : String(task.timeMinutes % 60).padStart(2, "0")) : ""}</p>) : null}
          </div> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key clock-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, index) => <div className="clock-key-item" key={task.id}><p>{index + 1}. {clockTaskAnswer(task, settings, worksheet.language)}</p>{task.type === "draw_hands" ? diagram(task.timeMinutes) : null}</div>)}</div></section> : null}
  </div>;
}
