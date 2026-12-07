"use client";
import { useEffect, useId, useRef, type Ref } from "react";
import { firstOperationIndex, formatOrderNumber, operatorSymbol, reductionTrace } from "@/lib/math/order-operations/expression";
import { errorStep, getOrderOperationsCopy, gradeOrderOperationsTask, gradeOrderOperationsWorksheet, numberPositions, operatorPositions, orderOperationsAnswerText, orderOperationsTaskPrompt, readOrderOperationsAnswer, type OrderOperationsAnswer, type OrderOperationsWorksheet } from "@/lib/math/order-operations/worksheet";
import { orderOperationsPrintPages } from "@/lib/math/order-operations/printLayout";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import MathText from "../MathTextSupport";
import OrderExpression from "./OrderExpression";
import "../length/length.css";
import "./order-operations.css";

export default function OrderOperationsWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  worksheet: OrderOperationsWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, answer: OrderOperationsAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number;
}) {
  const summaryRef = useRef<HTMLElement>(null), handled = useRef(0), feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handled.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || handled.current === feedbackRequest || !summaryRef.current) return;
    handled.current = feedbackRequest; summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const c = getOrderOperationsCopy(worksheet.language), common = getMeasurementCopy(worksheet.language), grade = gradeOrderOperationsWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? orderOperationsPrintPages(worksheet.tasks, worksheet.settings.taskType) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  return <div ref={printRef} className={"length-sheet order-sheet order-mode-" + worksheet.settings.taskType + (printMode ? " length-paper" : "")}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page order-page" key={startIndex}>
      {page === 0 ? <><div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40}/><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions}/></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="order-note">{c.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary"><h3>{common.autoSummaryTitle}</h3><p>{common.correct}: {grade.correctAuto} · {c.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p><div className="length-summary-cards">{[[common.correct, grade.correctAuto], [c.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks order-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, label = common.task + " " + number, id = feedbackId + "-" + number;
        const answer = readOrderOperationsAnswer(printMode ? undefined : answersByTaskId[task.id]), result = gradeOrderOperationsTask(task, answersByTaskId[task.id]);
        const feedback = showAutoCheck && !printMode, status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = status === "unanswered" ? common.unanswered : status === "correct" ? common.correct : status === "partial" ? c.partial : common.wrong;
        function change(index: number, value: string) {
          const values = Array.from({ length: result.fields.length }, (_, j) => j === index ? value : answer.values[j] ?? "");
          if (task.type === "parentheses" && index === 0 && values[1] && Number(values[1]) <= Number(value)) values[1] = "";
          onAnswerChange?.(task.id, { ...answer, values });
        }
        const fieldStatus = (index: number) => !feedback ? undefined : result.fields[index].isCorrect ? "correct" : result.fields[index].isAnswered ? "wrong" : "unanswered";
        function numericField(index: number, name: string) {
          return <label className="order-numeric"><span>{name}</span>{printMode ? <span className="order-blank"/> : <input type="text" inputMode={task.type === "error" && index === 0 ? "numeric" : "decimal"} maxLength={40} autoComplete="off" aria-label={label + ": " + name} value={answer.values[index] ?? ""} readOnly={readOnly} data-field-status={fieldStatus(index)} aria-invalid={fieldStatus(index) === "wrong" || undefined} aria-describedby={feedback ? id + "-feedback" : undefined} onChange={event => change(index, event.target.value)}/>}</label>;
        }
        const hint = task.type === "calculate" ? c.priority : task.type === "parentheses" ? c.parenthesesHint : task.type === "operators" ? c.operatorsHint : c.errorHint;
        return <div key={task.id} className={"length-task order-task" + (feedback ? " length-marked length-status-" + status : "")} role="group" aria-label={label + (feedback ? " — " + statusLabel : "")} aria-describedby={feedback ? id + "-feedback" : undefined} data-task-type={task.type} data-answer-status={feedback ? status : undefined}>
          <div className="order-heading"><span className="length-number">{number}</span><strong><MathText text={orderOperationsTaskPrompt(task, worksheet.language)}/></strong></div>
          {task.type === "error" ? <ol className="order-error-steps">{task.steps.map(({ tokens }, step) => <li key={step} data-given-error={feedback && step === errorStep(task) || undefined}><span>{step === 0 ? c.start : c.step + " " + step}:</span><OrderExpression tokens={tokens} language={worksheet.language}/>{feedback && step === errorStep(task) ? <strong className="order-given-error-label">{common.wrong}</strong> : null}</li>)}</ol> : <div className="order-main-expression"><OrderExpression tokens={task.tokens} language={worksheet.language} task={task} values={answer.values} paper={printMode} highlightIndex={worksheet.settings.showSupport && task.type === "calculate" && !printMode ? firstOperationIndex(task.tokens) : -1}/>{task.type === "parentheses" || task.type === "operators" ? <span className="order-target"> = {formatOrderNumber(task.target, worksheet.language)}</span> : null}</div>}
          {task.type === "parentheses" && !printMode ? <div className="order-parenthesis-controls">{[c.openBefore, c.closeAfter].map((name, index) => <fieldset key={name} data-field-status={fieldStatus(index)} aria-describedby={feedback ? id + "-feedback" : undefined}><legend>{name}</legend>{numberPositions(task).map((position, n, positions) => <button type="button" key={position} disabled={readOnly || index === 0 && n === positions.length - 1 || index === 1 && (n === 0 || !!answer.values[0] && n <= Number(answer.values[0]))} aria-label={label + ": " + name + " " + (n + 1) + " (" + formatOrderNumber(task.tokens[position] as number, worksheet.language) + ")"} aria-pressed={answer.values[index] === String(n)} onClick={() => change(index, String(n))}>{n + 1}: {formatOrderNumber(task.tokens[position] as number, worksheet.language)}</button>)}</fieldset>)}<button className="order-reset" type="button" disabled={readOnly} onClick={() => onAnswerChange?.(task.id, { ...answer, values: ["", ""] })}>{c.clearParentheses}</button></div> : null}
          {task.type === "operators" && !printMode ? <div className="order-operator-controls">{operatorPositions(task).map((_, index) => <fieldset key={index} data-field-status={fieldStatus(index)} aria-describedby={feedback ? id + "-feedback" : undefined}><legend>{c.operator} {index + 1}</legend>{task.operators.map(operator => <button type="button" key={operator} disabled={readOnly} aria-label={label + ": " + c.operator + " " + (index + 1) + " — " + (operator === "^" ? c.power : operatorSymbol(operator))} aria-pressed={answer.values[index] === operator} onClick={() => change(index, operator)}>{operatorSymbol(operator)}</button>)}</fieldset>)}</div> : null}
          {task.type === "calculate" ? numericField(0, c.answer) : task.type === "error" ? <div className="order-error-answer">{numericField(0, c.firstError)}{numericField(1, c.finalAnswer)}</div> : null}
          {worksheet.settings.showSupport && !printMode ? <p className="order-hint"><MathText text={hint}/></p> : null}
          {printMode ? <div className="order-paper-working">{c.working}: <span/></div> : <label className="order-working">{c.working}<textarea rows={2} maxLength={2000} aria-label={label + ": " + c.working} readOnly={readOnly} value={answer.working} onChange={event => onAnswerChange?.(task.id, { ...answer, working: event.target.value })}/></label>}
          {feedback ? <p id={id + "-feedback"} className={"length-result " + (status === "correct" ? "length-correct" : status === "unanswered" ? "length-unanswered" : "length-wrong")}><strong>{statusLabel}</strong>{!result.isCorrect ? <> · {common.correctAnswer}: {orderOperationsAnswerText(task, worksheet.language)}</> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key order-key"><h2>{common.answerKey}</h2><p>{c.alternatives}</p><div>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}. {orderOperationsAnswerText(task, worksheet.language)}</strong>{task.type === "calculate" || task.type === "error" ? <ol aria-label={c.solution}>{reductionTrace(task.tokens).slice(1).map((tokens, j) => <li key={j}>= <OrderExpression tokens={tokens} language={worksheet.language}/></li>)}</ol> : null}</div>)}</div></section> : null}
  </div>;
}
