"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { getStatisticsCopy, gradeStatisticsTask, gradeStatisticsWorksheet, parseStatisticsNumber, readStatisticsEntries, statisticsTaskAnswer, statisticsTaskPrompt, type StatisticsAnswer, type StatisticsWorksheet } from "@/lib/math/statistics/worksheet";
import { statisticsPrintPages } from "@/lib/math/statistics/printLayout";
import StatisticsDiagram from "./StatisticsDiagram";
import StatisticsFrequencyTable from "./StatisticsFrequencyTable";
import "../length/length.css";
import "./statistics.css";

export default function StatisticsWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: StatisticsWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: StatisticsAnswer) => void;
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
  const common = getMeasurementCopy(worksheet.language), copy = getStatisticsCopy(worksheet.language);
  const grade = gradeStatisticsWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? statisticsPrintPages(worksheet.tasks, worksheet.settings) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet statistics-sheet statistics-mode-${worksheet.settings.taskType}${worksheet.settings.showSupport ? " statistics-with-support" : ""}${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards statistics-summary-cards">{[[common.correct, grade.correctAuto], [copy.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks statistics-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1, value = answersByTaskId[task.id], label = `${common.task} ${number}`;
        const entries = readStatisticsEntries(printMode ? undefined : value, task.dataset.values.length);
        const result = gradeStatisticsTask(task, value), prompt = statisticsTaskPrompt(task, worksheet.language);
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partial : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const inputId = feedbackId + "-answer-" + number;
        const answer = typeof value === "string" ? value : "";
        const table = <StatisticsFrequencyTable dataset={task.dataset} language={worksheet.language} label={label} />;
        return <div className={`length-task statistics-task${task.type === "read_chart" || task.type === "draw_chart" ? " statistics-task-with-chart" : ""}${showFeedback ? " length-marked length-status-" + status : ""}`} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="statistics-heading"><span className="length-number">{number}</span><strong><MathText text={prompt} /></strong></div>
          <h3>{copy[task.dataset.theme]}</h3>
          {task.type === "frequency_table" ? <>
            <p className="statistics-observations"><strong>{copy.observations}:</strong> {task.observations.join(", ")}</p>
            <StatisticsFrequencyTable dataset={task.dataset} language={worksheet.language} label={label} blank={printMode} entries={printMode ? undefined : entries} correctByEntry={showFeedback ? result.correctByEntry : undefined} readOnly={readOnly} onChange={frequencies => onAnswerChange?.(task.id, { frequencies })} />
          </> : task.type === "central_tendency" ? table : <>
            {task.type === "draw_chart" ? table : null}
            <StatisticsDiagram dataset={task.dataset} chart={task.chart} language={worksheet.language} showSupport={worksheet.settings.showSupport} label={label}
              frequencies={task.type === "draw_chart" ? entries.map(entry => parseStatisticsNumber(entry)?.valueOf() ?? null) : task.dataset.frequencies} student={task.type === "draw_chart"} correctByEntry={task.type === "draw_chart" && showFeedback ? result.correctByEntry : undefined}
              onSelect={task.type === "draw_chart" && !printMode && !readOnly ? (i, frequency) => onAnswerChange?.(task.id, { frequencies: entries.map((entry, j) => i === j ? String(frequency) : entry) }) : undefined} />
            {task.type === "draw_chart" && !printMode && !readOnly ? <p className="statistics-hint">{copy.plotHint}</p> : null}
            {task.type === "draw_chart" && !printMode ? <StatisticsFrequencyTable dataset={task.dataset} language={worksheet.language} label={`${label}: ${copy.studentChart}`} entries={entries} correctByEntry={showFeedback ? result.correctByEntry : undefined} readOnly={readOnly} onChange={frequencies => onAnswerChange?.(task.id, { frequencies })} /> : null}
          </>}
          {task.type === "read_chart" || task.type === "central_tendency" ? <>
            {task.type === "central_tendency" && worksheet.settings.showSupport ? <p className="statistics-hint"><MathText text={copy[`${task.metric}Hint`]} /></p> : null}
            <div className="statistics-answer">{!printMode ? <><label htmlFor={inputId}>{common.answer}:</label><input id={inputId} aria-label={`${label}: ${common.answer}`} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} type="text" autoComplete="off" inputMode="text" maxLength={40} value={answer} readOnly={readOnly} onChange={event => onAnswerChange?.(task.id, event.target.value)} /></> : <>{common.answer}: <span className="length-answer-space" /></>}</div>
          </> : null}
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "statistics-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: {statisticsTaskAnswer(task, worksheet.language)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key statistics-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, index) => <div key={task.id} className="statistics-key-item"><p><strong>{index + 1}.</strong> {statisticsTaskAnswer(task, worksheet.language)}</p>{task.type === "draw_chart" ? <StatisticsDiagram dataset={task.dataset} chart={task.chart} language={worksheet.language} showSupport /> : null}</div>)}</div></section> : null}
  </div>;
}
