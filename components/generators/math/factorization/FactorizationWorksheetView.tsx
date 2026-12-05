"use client";

import { useEffect, useId, useRef, type CSSProperties, type Ref } from "react";
import MathText from "../MathTextSupport";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import { canonicalFactorTree, factorPairs, factorizationTaskAnswer, factorizationTaskPrompt, getFactorizationCopy, gradeFactorizationTask, gradeFactorizationWorksheet, readFactorizationAnswer, type FactorizationAnswer, type FactorizationWorksheet } from "@/lib/math/factorization/worksheet";
import { factorizationPageCapacity, factorizationPrintPages } from "@/lib/math/factorization/printLayout";
import FactorizationTree from "./FactorizationTree";
import { factorPairFeedback } from "@/lib/math/factorization/answerFeedback";
import "../length/length.css";
import "./factorization.css";

export default function FactorizationWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: { worksheet: FactorizationWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, value: FactorizationAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number }) {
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
  const common = getMeasurementCopy(worksheet.language), copy = getFactorizationCopy(worksheet.language), grade = gradeFactorizationWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? factorizationPrintPages(worksheet.tasks, worksheet.settings) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  const capacity = factorizationPageCapacity(worksheet.settings);
  const rowHeight = (count: number, height: number) => `${(height - (Math.ceil(count / 2) - 1) * 2) / Math.ceil(count / 2)}mm`;
  const printStyle = { "--factorization-first-row": rowHeight(capacity.first, 210), "--factorization-next-row": rowHeight(capacity.following, 252) } as CSSProperties;
  return <div ref={printRef} style={printMode ? printStyle : undefined} className={`length-sheet factorization-sheet${worksheet.settings.taskType === "mixed" ? " factorization-mixed" : ""}${printMode ? " length-paper" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page" key={page}>
      {page === 0 ? <>
        <div className="length-brand"><img src="/logo321ny.png" alt="321 skole" width={40} height={40} /><div><strong>321 skole</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : null}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary">
          <h3>{common.autoSummaryTitle}</h3>
          <p>{common.correct}: {grade.correctAuto} · {copy.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p>
          <div className="length-summary-cards factorization-summary-cards">{[[common.correct, grade.correctAuto], [copy.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        </section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks factorization-tasks">{tasks.map((task, index) => {
        const number = startIndex + index + 1, label = `${common.task} ${number}`, answer = readFactorizationAnswer(printMode ? null : answersByTaskId[task.id]), result = gradeFactorizationTask(task, answersByTaskId[task.id], worksheet.settings);
        const change = (next: Partial<FactorizationAnswer>) => onAnswerChange?.(task.id, { ...answer, ...next });
        const rowCount = factorPairs(task.number).length, pairs = Array.from({ length: Math.max(rowCount, answer.pairs.length) }, (_, i) => answer.pairs[i] ?? { left: "", right: "" });
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.isAnswered ? common.unanswered : result.isCorrect ? common.correct : result.isPartial ? copy.partial : common.wrong;
        const descriptionId = feedbackId + "-" + number;
        const pairFeedback = showFeedback && task.type === "factor_pairs" ? factorPairFeedback(task.number, pairs) : [];
        return <div className={"length-task factorization-task" + (showFeedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} key={task.id} data-task-type={task.type}>
          <div className="factorization-heading"><span className="length-number">{number}</span><strong><MathText text={factorizationTaskPrompt(task, worksheet.language)} /></strong></div>
          {worksheet.settings.showSupport && task.type !== "factor_tree" ? <p className="factorization-hint"><MathText text={task.type === "factor_pairs" ? copy.pairHint : task.type === "missing_factor" ? copy.missingHint : copy.primeHint} /></p> : null}
          {task.type === "factor_pairs" ? <div className="factor-pairs">{pairs.map((pair, i) => {
            const feedback = pairFeedback[i], pairId = descriptionId + "-pair-" + i;
            const text = feedback?.reason === "duplicate" ? copy.pairDuplicate : feedback?.reason === "incomplete" ? copy.pairIncomplete : feedback?.status === "correct" ? common.correct : feedback?.status === "unanswered" ? common.unanswered : `${common.wrong}: ${pair.left} × ${pair.right} ≠ ${task.number}`;
            return <div className="factor-pair-row" key={i} data-field-status={feedback?.status}><span className="factor-pair-index">{i + 1}.</span>{printMode ? <><span className="factor-pair-blank" /><span>×</span><span className="factor-pair-blank" /></> : <><input type="text" inputMode="numeric" autoComplete="off" maxLength={12} aria-label={`${label}: ${copy.pair} ${i + 1}, ${copy.leftFactor}`} aria-invalid={feedback?.status === "wrong" ? true : undefined} aria-describedby={feedback ? pairId : undefined} value={pair.left} readOnly={readOnly} onChange={event => change({ pairs: pairs.map((p, n) => n === i ? { ...p, left: event.target.value } : p) })} /><span>×</span><input type="text" inputMode="numeric" autoComplete="off" maxLength={12} aria-label={`${label}: ${copy.pair} ${i + 1}, ${copy.rightFactor}`} aria-invalid={feedback?.status === "wrong" ? true : undefined} aria-describedby={feedback ? pairId : undefined} value={pair.right} readOnly={readOnly} onChange={event => change({ pairs: pairs.map((p, n) => n === i ? { ...p, right: event.target.value } : p) })} /></>}<span>= {task.number}</span>{feedback ? <small id={pairId}>{text}</small> : null}</div>;
          })}</div>
            : task.type === "factor_tree" ? <FactorizationTree number={task.number} nodes={answer.nodes} language={worksheet.language} label={label} printMode={printMode} readOnly={readOnly} showFeedback={showFeedback} onChange={nodes => change({ nodes })} />
              : <div className="factorization-answer">{printMode ? <><span>{copy.answer}:</span><span className="factorization-answer-space" /></> : <label>{copy.answer}<input type="text" inputMode={task.type === "missing_factor" ? "numeric" : "text"} autoComplete="off" maxLength={240} aria-label={`${label}: ${copy.answer}`} aria-invalid={showFeedback && result.isAnswered && !result.isCorrect ? true : undefined} aria-describedby={showFeedback ? descriptionId : undefined} data-field-status={showFeedback ? status : undefined} value={answer.value} readOnly={readOnly} onChange={event => change({ value: event.target.value })} /></label>}</div>}
          {showFeedback ? <p id={descriptionId} className={"length-result " + (result.isCorrect ? "length-correct" : result.isPartial ? "factorization-partial" : result.isAnswered ? "length-wrong" : "length-unanswered")}><strong>{statusLabel}{result.isPartial ? ` (${Math.round(result.points * 100)}%)` : ""}</strong>{!result.isCorrect ? <span> · {common.correctAnswer}: {factorizationTaskAnswer(task, worksheet.settings)}</span> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key factorization-key"><h2>{common.answerKey}</h2>{worksheet.tasks.map((task, i) => <div className="factorization-key-item" key={task.id}><strong>{i + 1}.</strong> {factorizationTaskAnswer(task, worksheet.settings)}{task.type === "factor_tree" ? <><p>{copy.treeExample}</p><FactorizationTree number={task.number} nodes={canonicalFactorTree(task.number)} language={worksheet.language} label={`${common.task} ${i + 1}`} answerKey printMode /></> : null}</div>)}</section> : null}
  </div>;
}
