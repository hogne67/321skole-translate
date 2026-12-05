"use client";

import { useEffect, useId, useRef, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { WORD_PROBLEMS_TASKS_PER_PAGE, getWordProblemsCopy, gradeWordProblemsTask, gradeWordProblemsWorksheet, readWordProblemsAnswer, wordProblemsAnswerText, wordProblemsPlan, wordProblemsSymbols, wordProblemsUnitLabel, wordProblemsUnitOptions, type WordProblemsAnswer, type WordProblemsWorksheet } from "@/lib/math/word-problems/worksheet";
import { wordProblemsTaskPrompt } from "@/lib/math/word-problems/prompts";
import { wordProblemsPrintPages } from "@/lib/math/word-problems/printLayout";
import "../length/length.css";
import "./word-problems.css";

export default function WordProblemsWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: WordProblemsWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: WordProblemsAnswer) => void;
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
  const common = getMeasurementCopy(worksheet.language), copy = getWordProblemsCopy(worksheet.language), grade = gradeWordProblemsWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? wordProblemsPrintPages(worksheet.tasks, worksheet.settings) : Array.from({ length: Math.ceil(worksheet.tasks.length / WORD_PROBLEMS_TASKS_PER_PAGE) }, (_, i) => ({ tasks: worksheet.tasks.slice(i * WORD_PROBLEMS_TASKS_PER_PAGE, (i + 1) * WORD_PROBLEMS_TASKS_PER_PAGE), startIndex: i * WORD_PROBLEMS_TASKS_PER_PAGE }));
  return <div ref={printRef} className={`length-sheet word-problems-sheet${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="word-problems-note">{copy.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partialCount}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards word-problems-summary-cards">{[[common.correct, grade.correctAuto], [copy.partialCount, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks word-problems-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, answer = readWordProblemsAnswer(printMode ? undefined : answersByTaskId[task.id]), result = gradeWordProblemsTask(task, answersByTaskId[task.id]);
        const label = `${common.task} ${number}`, change = (next: Partial<WordProblemsAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partialCount : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const valueStatus = !answer.value.trim() ? "unanswered" : result.valueCorrect ? "correct" : "wrong";
        const unitStatus = !answer.unit.trim() ? "unanswered" : result.unitCorrect ? "correct" : "wrong";
        return <div className={"length-task word-problems-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="word-problems-heading"><span className="length-number">{number}</span><strong><MathText text={wordProblemsTaskPrompt(task, worksheet.language)} /></strong></div>
          {worksheet.settings.showSupport ? <p className="word-problems-hint"><MathText text={task.values.length === 3 ? copy.twoHint : copy.hint} /></p> : null}
          <div className="word-problems-working">{printMode ? <><span>{copy.working}:</span><div className="word-problems-lines" /></> : <label>{copy.working}<textarea aria-label={`${label}: ${copy.working}`} rows={3} maxLength={2000} value={answer.working} readOnly={readOnly} onChange={event => change({ working: event.target.value })} /></label>}</div>
          <div className="word-problems-answer">{printMode ? <><span>{copy.answer}:</span><span className="word-problems-blank" /></> : <>
            <label data-field-status={showFeedback ? valueStatus : undefined}>{copy.answer}<input type="text" inputMode="decimal" autoComplete="off" maxLength={40} aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && valueStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-value" : undefined} value={answer.value} readOnly={readOnly} onChange={event => change({ value: event.target.value })} />{showFeedback ? <small id={descriptionId + "-value"}>{valueStatus === "correct" ? common.correct : <>{valueStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {result.correctAnswer.value}</>}</small> : null}</label>
            <label data-field-status={showFeedback ? unitStatus : undefined}>{copy.unit}<select aria-label={`${label}: ${copy.unit}`} aria-invalid={showFeedback && unitStatus === "wrong" ? true : undefined} aria-describedby={showFeedback ? descriptionId + "-unit" : undefined} disabled={readOnly} value={answer.unit} onChange={event => change({ unit: event.target.value })}><option value="">{copy.chooseUnit}</option>{wordProblemsUnitOptions(task).map(unit => <option key={unit} value={unit}>{wordProblemsUnitLabel(unit, worksheet.language)}</option>)}</select>{showFeedback ? <small id={descriptionId + "-unit"}>{unitStatus === "correct" ? common.correct : <>{unitStatus === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: {wordProblemsUnitLabel(result.correctAnswer.unit, worksheet.language)}</>}</small> : null}</label>
          </>}</div>
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "word-problems-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{result.isPartial ? <span> · {copy.partial}</span> : null}{!result.isCorrect ? <span> · {common.correctAnswer}: {wordProblemsAnswerText(task, worksheet.language)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key word-problems-key"><h2>{common.answerKey}</h2><p>{copy.example}</p>{worksheet.tasks.map((task, i) => {
      return <div className="word-problems-key-item" key={task.id}><strong>{i + 1}. {wordProblemsAnswerText(task, worksheet.language)}</strong><p>{wordProblemsPlan(task).map(step => `${step.left} ${wordProblemsSymbols[step.operation]} ${step.right} = ${step.result}`).join(" · ")}</p></div>;
    })}</section> : null}
  </div>;
}
