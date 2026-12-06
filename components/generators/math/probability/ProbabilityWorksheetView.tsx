"use client";
import { useEffect, useId, useRef, type Ref } from "react";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { getProbabilityCopy, gradeProbabilityTask, gradeProbabilityWorksheet, readProbabilityAnswer, probabilityAnswerText, probabilityChoices, probabilityTaskPrompt, probabilitySolution, type ProbabilityAnswer, type ProbabilityWorksheet } from "@/lib/math/probability/worksheet";
import { probabilityPrintPages } from "@/lib/math/probability/printLayout";
import MathText from "../MathTextSupport";
import ProbabilityDiagram from "./ProbabilityDiagram";
import ProbabilityAnswerInput, { ProbabilityAnswerText } from "./ProbabilityAnswerInput";
import "../length/length.css";
import "./probability.css";
export default function ProbabilityWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  worksheet: ProbabilityWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, answer: ProbabilityAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number;
}) {
  const summaryRef = useRef<HTMLElement>(null), handled = useRef(0), feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handled.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || feedbackRequest === handled.current || !summaryRef.current) return;
    handled.current = feedbackRequest; summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const c = getProbabilityCopy(worksheet.language), common = getMeasurementCopy(worksheet.language), grade = gradeProbabilityWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? probabilityPrintPages(worksheet.tasks, worksheet.settings.showSupport) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={`length-sheet probability-sheet${printMode ? " length-paper" : ""}${worksheet.settings.showSupport ? " probability-with-support" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={startIndex}>
      {page === 0 ? <><div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40} /><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div><h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="probability-note">{c.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary"><h3>{common.autoSummaryTitle}</h3><p>{common.correct}: {grade.correctAuto} · {c.partialCount}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p><div className="length-summary-cards probability-summary-cards">{[[common.correct, grade.correctAuto], [c.partialCount, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, `${grade.percentAuto}%`]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks probability-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1, label = `${common.task} ${number}`, answer = readProbabilityAnswer(printMode ? undefined : answersByTaskId[task.id]), result = gradeProbabilityTask(task, answersByTaskId[task.id]);
        const feedback = showAutoCheck && !printMode, status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? c.partialCount : common.wrong;
        const descriptionId = `${feedbackId}-${number}`, choice = task.type === "compare" || task.type === "classify";
        const change = (next: Partial<ProbabilityAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const fieldStatus = (key: "value" | "favourable") => !answer[key].trim() ? "unanswered" : result.fields[key] ? "correct" : "wrong";
        const answerLabel = (key: "value" | "favourable") => key === "favourable" ? c.favourable : choice ? c.choice : c.answer;
        const expectedLabel = (key: "value" | "favourable") => choice ? c[result.correctAnswer.value as "A"] : result.correctAnswer[key];
        return <div key={task.id} className={`length-task probability-task${feedback ? ` length-marked length-status-${status}` : ""}`} role="group" aria-label={label + (feedback ? ` — ${statusLabel}` : "")} aria-describedby={feedback ? descriptionId : undefined} data-answer-status={feedback ? status : undefined}>
          <div className="probability-heading"><span className="length-number">{number}</span><strong><MathText text={probabilityTaskPrompt(task, worksheet.language)} /></strong></div>
          {worksheet.settings.showSupport ? <ProbabilityDiagram task={task} language={worksheet.language} /> : null}
          <div className="probability-answers">{(task.type === "compound" ? ["favourable", "value"] as const : ["value"] as const).map(key => printMode ? <div className="probability-print-answer" key={key}><span>{answerLabel(key)}:</span>{key === "value" && !choice ? <span className="probability-print-fraction" aria-label={c.fraction}><span /><span /></span> : <span className="probability-blank" />}</div> : <div className="probability-answer-field" key={key} data-field-status={feedback ? fieldStatus(key) : undefined}><span>{answerLabel(key)}</span>
            {choice ? <select aria-label={`${label}: ${answerLabel(key)}`} disabled={readOnly} value={answer.value} aria-invalid={feedback && fieldStatus(key) === "wrong" || undefined} aria-describedby={feedback ? `${descriptionId}-${key}` : undefined} onChange={e => change({ value: e.target.value })}><option value="">{c.choice}</option>{probabilityChoices(task).map(value => <option key={value} value={value}>{c[value]}</option>)}</select> : key === "value" ? <ProbabilityAnswerInput value={answer.value} format={answer.format} language={worksheet.language} label={`${label}: ${c.answer}`} readOnly={readOnly} invalid={feedback && fieldStatus(key) === "wrong"} describedBy={feedback ? `${descriptionId}-${key}` : undefined} onChange={(value, format) => change({ value, format })} /> : <input type="text" inputMode="numeric" maxLength={40} autoComplete="off" aria-label={`${label}: ${answerLabel(key)}`} readOnly={readOnly} value={answer[key]} aria-invalid={feedback && fieldStatus(key) === "wrong" || undefined} aria-describedby={feedback ? `${descriptionId}-${key}` : undefined} onChange={e => change({ [key]: e.target.value })} />}
            {feedback ? <small id={`${descriptionId}-${key}`}>{fieldStatus(key) === "correct" ? common.correct : <>{fieldStatus(key) === "unanswered" ? common.unanswered : common.wrong} · {common.correctAnswer}: <ProbabilityAnswerText text={expectedLabel(key) ?? ""} language={worksheet.language} /></>}</small> : null}
          </div>)}</div>
          <div className="probability-working">{printMode ? <><span>{c.working}:</span><div className="probability-lines" /></> : <label>{c.working}<textarea rows={2} maxLength={2000} aria-label={`${label}: ${c.working}`} readOnly={readOnly} value={answer.working} onChange={e => change({ working: e.target.value })} /></label>}</div>
          {feedback ? <p id={descriptionId} className={`length-result ${status === "correct" ? "length-correct" : status === "partial" ? "probability-partial" : status === "unanswered" ? "length-unanswered" : "length-wrong"}`}><strong>{statusLabel}</strong>{!result.isCorrect ? <> · {common.correctAnswer}: <ProbabilityAnswerText text={probabilityAnswerText(task, worksheet.language)} language={worksheet.language} /></> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key probability-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, index) => <div key={task.id}><strong>{index + 1}. <ProbabilityAnswerText text={probabilityAnswerText(task, worksheet.language)} language={worksheet.language} /></strong><p><ProbabilityAnswerText text={probabilitySolution(task, worksheet.language)} language={worksheet.language} /></p></div>)}</div></section> : null}
  </div>;
}
