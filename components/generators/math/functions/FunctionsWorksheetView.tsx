"use client";
import { useEffect, useId, useRef, type Ref } from "react";
import { evaluateFunction, formatFunctionNumber, functionRule, functionsAnswerText, functionsTaskHint, functionsTaskPrompt, getFunctionsCopy, gradeFunctionsTask, gradeFunctionsWorksheet, readFunctionsAnswer, type FunctionsAnswer, type FunctionsWorksheet } from "@/lib/math/functions/worksheet";
import { functionsPrintPages } from "@/lib/math/functions/printLayout";
import { getMeasurementCopy } from "@/lib/math/measurement/worksheet";
import MathText from "../MathTextSupport";
import FunctionGraph from "./FunctionGraph";
import "../length/length.css";
import "./functions.css";

export default function FunctionsWorksheetView({ worksheet, answersByTaskId = {}, onAnswerChange, readOnly = false, showAutoCheck = false, printMode = false, printRef, showSummary = true, feedbackRequest = 0 }: {
  worksheet: FunctionsWorksheet; answersByTaskId?: Record<string, unknown>; onAnswerChange?: (id: string, answer: FunctionsAnswer) => void; readOnly?: boolean; showAutoCheck?: boolean; printMode?: boolean; printRef?: Ref<HTMLDivElement>; showSummary?: boolean; feedbackRequest?: number;
}) {
  const summaryRef = useRef<HTMLElement>(null), handled = useRef(0), feedbackId = useId();
  useEffect(() => {
    if (!feedbackRequest) { handled.current = 0; return; }
    if (!showAutoCheck || !showSummary || printMode || handled.current === feedbackRequest || !summaryRef.current) return;
    handled.current = feedbackRequest; summaryRef.current.focus({ preventScroll: true });
    summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [feedbackRequest, showAutoCheck, showSummary, printMode]);
  const c = getFunctionsCopy(worksheet.language), common = getMeasurementCopy(worksheet.language), grade = gradeFunctionsWorksheet(worksheet, answersByTaskId);
  const pages = printMode ? functionsPrintPages(worksheet.tasks, worksheet.settings.taskType) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  const f = (n: number) => formatFunctionNumber(n, worksheet.language);
  return <div ref={printRef} className={"length-sheet functions-sheet functions-mode-" + worksheet.settings.taskType + (printMode ? " length-paper" : "")}>
    {pages.map(({ tasks, startIndex }, page) => <section className="length-page functions-page" key={startIndex}>
      {page === 0 ? <><div className="length-brand"><img src="/logo321ny.png" alt={worksheet.language === "nb" ? "321 skole" : "321 school"} width={40} height={40} /><div><strong>{worksheet.language === "nb" ? "321 skole" : "321 school"}</strong><small>321school.com</small></div><span>{common.worksheet}</span></div>
        <h2>{worksheet.title}</h2><div className="length-instructions"><MathText text={worksheet.instructions} /></div>
        {printMode ? <div className="length-identity"><span>{common.name}:</span><span>{common.date}:</span><span>{common.className}:</span></div> : <p className="functions-note">{c.checkNote}</p>}
        {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={common.autoSummaryTitle} className="length-summary"><h3>{common.autoSummaryTitle}</h3><p>{common.correct}: {grade.correctAuto} · {c.partial}: {grade.partialAuto} · {common.wrong}: {grade.wrongAuto} · {common.unanswered}: {grade.unansweredAuto} · {common.score}: {grade.percentAuto}%</p><div className="length-summary-cards">{[[common.correct, grade.correctAuto], [c.partial, grade.partialAuto], [common.wrong, grade.wrongAuto], [common.unanswered, grade.unansweredAuto], [common.score, grade.percentAuto + "%"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section> : null}
      </> : <h2 className="length-continuation">{worksheet.title}</h2>}
      <div className="length-tasks functions-tasks">{tasks.map((task, i) => {
        const number = startIndex + i + 1, label = common.task + " " + number, answer = readFunctionsAnswer(printMode ? undefined : answersByTaskId[task.id]), result = gradeFunctionsTask(task, answersByTaskId[task.id]);
        const feedback = showAutoCheck && !printMode, status = !result.isAnswered ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = status === "partial" ? c.partial : status === "unanswered" ? common.unanswered : status === "correct" ? common.correct : common.wrong;
        const id = feedbackId + "-" + number;
        function changeValue(index: number, value: string) {
          const values = Array.from({ length: result.fields.length }, (_, j) => j === index ? value : answer.values[j] ?? "");
          onAnswerChange?.(task.id, { ...answer, values });
        }
        function field(index: number, name: string) {
          if (printMode) return <span className="functions-blank" />;
          const state = result.fields[index], wrong = feedback && state.isAnswered && !state.isCorrect;
          return <input type="text" inputMode="decimal" maxLength={40} autoComplete="off" aria-label={label + ": " + name} value={answer.values[index] ?? ""} readOnly={readOnly}
            aria-invalid={wrong || undefined} aria-describedby={feedback ? id + "-feedback" : undefined} data-field-status={feedback ? state.isCorrect ? "correct" : state.isAnswered ? "wrong" : "unanswered" : undefined}
            onChange={event => changeValue(index, event.target.value)} />;
        }
        return <div key={task.id} className={"length-task functions-task" + (feedback ? " length-marked length-status-" + status : "")} data-task-type={task.type} data-answer-status={feedback ? status : undefined} role="group" aria-label={label + (feedback ? " — " + statusLabel : "")} aria-describedby={feedback ? id + "-feedback" : undefined}>
          <div className="functions-heading"><span className="length-number">{number}</span><strong><MathText text={functionsTaskPrompt(task, worksheet.language)} /></strong></div>
          {task.type === "machine" ? <div className="functions-machine">
            <div><small>{c.input}</small>{task.missingInput ? field(0, c.input) : <strong>{f(task.xs[0])}</strong>}</div><span aria-hidden="true">→</span>
            <div className="functions-operation">{worksheet.settings.showSupport ? <>{task.a !== 1 ? <span>× {f(task.a)}</span> : null}{task.b !== 0 ? <span>{task.b < 0 ? "−" : "+"} {f(Math.abs(task.b))}</span> : null}</> : functionRule(task, worksheet.language)}</div>
            <span aria-hidden="true">→</span><div><small>{c.output}</small>{task.missingInput ? <strong>{f(evaluateFunction(task, task.xs[0]))}</strong> : field(0, c.output)}</div>
          </div> : <>
            {task.type === "table" || task.type === "graph" && task.plot ? <p className="functions-rule">{functionRule(task, worksheet.language)}</p> : null}
            {task.type === "graph" ? <FunctionGraph task={task} language={worksheet.language} values={printMode ? [] : answer.values} onChange={task.plot && !printMode && !readOnly ? changeValue : undefined} correction={feedback && !result.isCorrect} /> : null}
            <table className="functions-table"><caption className="sr-only">{label + ": x, y"}</caption><tbody><tr><th scope="row">x</th>{task.xs.map(x => <td key={x}>{f(x)}</td>)}</tr><tr><th scope="row">y</th>{task.xs.map((x, j) => <td key={x}>{task.type === "rule" ? f(evaluateFunction(task, x)) : field(j, c.yValue + " " + c.at + " " + f(x))}</td>)}</tr></tbody></table>
            {task.type === "rule" ? <div className="functions-rule-fields"><span>y =</span><label><span>{c.coefficient}</span>{field(0, c.coefficient)}</label><span>· x +</span><label><span>{c.constant}</span>{field(1, c.constant)}</label></div> : null}
            {printMode && task.type === "graph" && task.plot ? <p className="functions-connect">{c.connect}</p> : null}
          </>}
          {worksheet.settings.showSupport && !printMode ? <p className="functions-hint"><MathText text={functionsTaskHint(task, worksheet.language)} /></p> : null}
          {printMode ? task.type !== "machine" ? <div className="functions-paper-working">{c.working}: <span /></div> : null : <label className="functions-working">{c.working}<textarea rows={2} maxLength={2000} aria-label={label + ": " + c.working} readOnly={readOnly} value={answer.working} onChange={event => onAnswerChange?.(task.id, { ...answer, working: event.target.value })} /></label>}
          {feedback ? <p id={id + "-feedback"} className={"length-result " + (status === "correct" ? "length-correct" : status === "unanswered" ? "length-unanswered" : "length-wrong")}><strong>{statusLabel}</strong>{!result.isCorrect ? <> · {common.correctAnswer}: {functionsAnswerText(task, worksheet.language)}</> : null}</p> : null}
        </div>;
      })}</div>
    </section>)}
    {printMode && worksheet.showAnswerKey ? <section className="length-key functions-key"><h2>{common.answerKey}</h2><div>{worksheet.tasks.map((task, i) => <div key={task.id}><strong>{i + 1}. {functionsAnswerText(task, worksheet.language)}</strong>{task.type === "graph" && task.plot ? <FunctionGraph task={task} language={worksheet.language} solution /> : null}</div>)}</div></section> : null}
  </div>;
}
