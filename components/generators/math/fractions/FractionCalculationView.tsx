"use client";

import { useEffect, useId, useRef } from "react";
import MathText from "@/components/generators/math/MathTextSupport";

import { getFractionCopy } from "@/lib/math/fractions/uiCopy";
import { getCalculationCopy } from "@/lib/math/fractions/calculationCopy";
import { gradeFractionWorksheet } from "@/lib/math/fractions/gradeWorksheet";
import { FRACTION_CALCULATION_SYMBOLS } from "@/lib/math/fractions/calculationOperations";
import type { FractionWorksheet } from "@/lib/math/fractions/types";
import FractionDisplay from "./FractionDisplay";
import FractionInput from "./FractionInput";
import "./fractionCalculation.css";
import { fractionCalculationPrintPages } from "@/lib/math/fractions/calculationPrintLayout";

export default function FractionCalculationView({ worksheet, answers, onAnswerChange, readOnly, showAutoCheck, printMode, showIdentityFields, showAnswerKey, printRef, embedded, showSummary = true, feedbackRequest = 0 }: {
  showSummary?: boolean; feedbackRequest?: number;
  worksheet: FractionWorksheet; answers: Record<string, unknown>;
  onAnswerChange: (id: string, value: string) => void;
  readOnly: boolean; showAutoCheck: boolean; printMode: boolean;
  showIdentityFields: boolean; showAnswerKey: boolean;
  printRef?: React.RefObject<HTMLDivElement | null>; embedded: boolean;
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
  const copy = getFractionCopy(worksheet.language), calc = getCalculationCopy(worksheet.language);
  const grade = gradeFractionWorksheet(worksheet, answers);
  const pages = printMode ? fractionCalculationPrintPages(worksheet.tasks) : [{ tasks: worksheet.tasks, startIndex: 0 }];
  if (!pages.length) pages.push({ tasks: [], startIndex: 0 });
  return <div ref={printRef} className={`fraction-worksheet fraction-calculation ${printMode ? "print-root" : ""}`}>
    {pages.map(({ tasks, startIndex }, page) => <section className="fraction-calculation-page" key={startIndex}>
      {page === 0 ? <>
    <header className="fraction-worksheet-header pb-5">
      {!embedded ? <div className="fraction-worksheet-brand mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><img src="/logo321ny.png" alt={`321 ${copy.school}`} className="h-12 w-auto" /><div><div className="text-lg font-extrabold">321 {copy.school}</div><div className="text-xs font-semibold text-slate-500">321school.com</div></div></div>
        <span className="rounded-lg bg-slate-50 px-3 py-1 text-xs text-slate-600">{copy.worksheet}</span>
      </div> : null}
      <h2 className="text-2xl font-bold">{worksheet.title}</h2>
      <p className="mt-2 text-sm text-slate-600"><MathText text={worksheet.calculation?.requireReduced ? calc.reducedInstructions : calc.instructions} /></p>
      {showIdentityFields ? <div className="fraction-worksheet-identity mt-5 grid grid-cols-2 gap-2">
        {[copy.name, copy.date, copy.classLabel].map((label, index) => <div key={label} className={`rounded-lg bg-slate-50 px-3 py-2 text-xs ${index === 2 ? "col-span-2" : ""}`}>{label}:</div>)}
      </div> : null}
    </header>
      </> : <h2 className="fraction-calculation-continuation">{worksheet.title}</h2>}

    {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={copy.autoSummaryTitle} className="fraction-calculation-summary mb-6 scroll-mt-24 rounded-2xl border border-blue-200 bg-blue-50 p-5">
      <h3 className="mb-3 text-2xl font-bold">{copy.autoSummaryTitle}</h3>
      <p className="mb-4 text-base text-slate-700">{copy.correct}: {grade.correctAuto} · {calc.partial}: {grade.partialAuto} · {calc.wrong}: {grade.wrongAuto} · {calc.unanswered}: {grade.unansweredAuto} · {calc.score}: {grade.percentAuto ?? 0}%</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[[copy.correct, grade.correctAuto], [calc.partial, grade.partialAuto], [calc.wrong, grade.wrongAuto], [calc.unanswered, grade.unansweredAuto], [calc.score, grade.percentAuto == null ? "—" : grade.percentAuto + "%"]].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-4"><div className="text-sm font-semibold text-slate-600">{label}</div><div className="text-3xl font-bold sm:text-4xl">{value}</div></div>)}
      </div>
    </section> : null}

    <div className="fraction-calculation-tasks">
      {tasks.map((task, index) => {
        const id = task.id || `task-${startIndex + index}`, result = grade.byTask[id], value = typeof answers[id] === "string" ? answers[id] as string : "";
        const showFeedback = showAutoCheck && !printMode;
        const status = !result.hasAnswer ? "unanswered" : result.isCorrect ? "correct" : result.isPartial ? "partial" : "wrong";
        const statusLabel = !result.hasAnswer ? calc.unanswered : result.isCorrect ? copy.correct : result.isPartial ? calc.partial : calc.wrong;
        const descriptionId = feedbackId + "-" + (startIndex + index);
        return <article key={id} role="group" aria-label={copy.task + " " + (startIndex + index + 1) + (showFeedback ? " — " + statusLabel : "")} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} className={"fraction-calculation-task" + (showFeedback ? " fraction-calculation-marked fraction-calculation-" + status : "")}>
          <div className="fraction-calculation-expression">
            <span className="fraction-calculation-number">{startIndex + index + 1}</span>
            {task.calculation ? <><FractionDisplay fraction={task.calculation.left} size="sm" /><span className="font-bold" data-operation={task.calculation.operation}>{FRACTION_CALCULATION_SYMBOLS[task.calculation.operation]}</span><FractionDisplay fraction={task.calculation.right} size="sm" /><span className="font-bold">=</span></> : <span>{task.prompt}</span>}
            {printMode ? <div className="fraction-calculation-blank" aria-label={copy.answer}><div /><span /><div /></div> : <FractionInput
              value={value} disabled={readOnly} language={worksheet.language} compact
              label={`${copy.task} ${index + 1}: ${calc.answerLabel}`}
              onChange={value => onAnswerChange(id, value)}
            />}
          </div>
          {showFeedback ? <div id={descriptionId} className={"fraction-calculation-feedback " + (result.isCorrect ? "text-emerald-800" : result.isPartial ? "text-amber-900" : "text-red-800")}>
            <strong>{statusLabel}{result.isPartial ? " (50%)" : null}</strong>
            {result.isPartial ? <div>{calc.reduceFeedback}</div> : null}
            {!result.isCorrect ? <span className="mt-1 flex flex-wrap items-center gap-2"><span>{copy.correctAnswerLabel}:</span><FractionDisplay value={result.correctAnswer} size="sm" /></span> : null}
          </div> : null}
        </article>;
      })}
    </div>

    </section>)}
    {showAnswerKey ? <section className="fraction-answer-key mt-8 border-t-2 border-slate-300 pt-6">
      <h3 className="mb-5 text-xl font-bold">{copy.answerKeyTitle}</h3>
      <div className="grid gap-4 sm:grid-cols-3">{worksheet.tasks.map((task, index) => <div key={task.id} className="flex items-center gap-3 border-b border-slate-200 pb-2"><span className="text-xs font-semibold">{index + 1}.</span><FractionDisplay value={grade.byTask[task.id || `task-${index}`].correctAnswer} size="sm" /></div>)}</div>
    </section> : null}

  </div>;
}
