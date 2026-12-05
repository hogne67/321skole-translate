// components/generators/math/fractions/FractionWorksheetView.tsx
"use client";

import MathText from "@/components/generators/math/MathTextSupport";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getFractionCopy } from "@/lib/math/fractions/uiCopy";
import "./fractionWorksheet.css";
import { fractionVisualPrintPages } from "@/lib/math/fractions/printLayout";
import FractionDisplay from "@/components/generators/math/fractions/FractionDisplay";
import FractionInput from "@/components/generators/math/fractions/FractionInput";
import FractionShadeInput from "@/components/generators/math/fractions/FractionShadeInput";
import FractionVisual from "@/components/generators/math/fractions/FractionVisual";
import { gradeFractionTask, normalizeFractionText as normalizeAnswerText } from "@/lib/math/fractions/gradeWorksheet";
import FractionCalculationView from "./FractionCalculationView";
import type { FractionTask, FractionWorksheet } from "@/lib/math/fractions/types";

type TFn = (key: string) => string;

export type FractionAnswersByTaskId = Record<string, unknown>;

function getAnswerLabel(t?: TFn) {
    if (!t) return "Svar";
    const value = t("answer");
    return value === "answer" || value === "mathFractions.answer" ? "Svar" : value;
}

function getWorksheetLabel(t?: TFn) {
    if (!t) return "Arbeidsark";
    const value = t("worksheet");
    return value === "worksheet" || value === "mathFractions.worksheet"
        ? "Arbeidsark"
        : value;
}

function answerToString(value: unknown): string {
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    return "";
}

function getTaskPromptLabel(task: FractionTask, language: string) {
    if (task.type === "shade_fraction") {
        if (language === "en") return "Shade";
        if (language === "pt") return "Pinta";
        return "Fargelegg";
    }

    if (task.type === "write_fraction") {
        if (language === "en") return "Write the fraction.";
        if (language === "pt") return "Escreve a fração.";
        return "Skriv riktig brøk.";
    }

    return task.prompt;
}

export default function FractionWorksheetView({
    worksheet,
    t,
    tBrand,
    printRef,
    showIdentityFields = true,
    answersByTaskId,
    onAnswerChange,
    readOnly = false,
    showAutoCheck = true,
    variant = "worksheet",
    includeHints,
    printMode = false,
    showAnswerKey,
    showSummary = true,
    feedbackRequest = 0,
}: {
    worksheet: FractionWorksheet;
    t?: TFn;
    tBrand?: TFn;
    printRef?: React.RefObject<HTMLDivElement | null>;
    showIdentityFields?: boolean;
    answersByTaskId?: FractionAnswersByTaskId;
    onAnswerChange?: (taskId: string, value: unknown) => void;
    readOnly?: boolean;
    showAutoCheck?: boolean;
    variant?: "worksheet" | "embedded" | "generator";
    includeHints?: boolean;
    printMode?: boolean;
    showAnswerKey?: boolean;
    showSummary?: boolean;
    feedbackRequest?: number;
}) {
    const summaryRef = useRef<HTMLElement>(null);
    const handledRequest = useRef(0);
    const feedbackId = useId();
    useEffect(() => {
        if (!feedbackRequest) { handledRequest.current = 0; return; }
        if (!showAutoCheck || !showSummary || printMode || worksheet.topic === "calculation" || feedbackRequest === handledRequest.current || !summaryRef.current) return;
        handledRequest.current = feedbackRequest;
        summaryRef.current.focus({ preventScroll: true });
        summaryRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }, [feedbackRequest, showAutoCheck, showSummary, printMode, worksheet.topic]);
    const [localAnswers, setLocalAnswers] = useState<FractionAnswersByTaskId>({});
    const shouldShowHints = includeHints ?? worksheet.showHints ?? true;
    const shouldShowAnswerKey = showAnswerKey ?? (variant !== "embedded" && worksheet.showAnswerKey);

    useEffect(() => {
        setLocalAnswers({});
    }, [worksheet]);

    const answers = useMemo(() => {
        return {
            ...(answersByTaskId ?? {}),
            ...localAnswers,
        };
    }, [answersByTaskId, localAnswers]);

    function setAnswer(taskId: string, value: unknown) {
        if (readOnly) return;

        setLocalAnswers((prev) => ({
            ...prev,
            [taskId]: value,
        }));

        onAnswerChange?.(taskId, value);
    }

    const results = useMemo(() => {
        return worksheet.tasks.map((task, idx) => {
            const taskId = task.id || `task-${idx}`;
            const studentAnswer = answers[taskId];
            return { taskId, ...gradeFractionTask(task, studentAnswer, worksheet.calculation?.requireReduced) };
        });
    }, [worksheet.tasks, worksheet.calculation?.requireReduced, answers]);

    const correctCount = results.filter((result) => result.isCorrect === true).length;
    const wrongCount = results.filter((result) => result.hasAnswer && !result.isCorrect).length;
    const unansweredCount = results.filter((result) => !result.hasAnswer).length;

    const copy = getFractionCopy(worksheet.language);
    const answerLabel = t ? getAnswerLabel(t) : copy.answer;
    const school = tBrand ? tBrand("school") : copy.school;
    const documentView = printMode || variant === "generator";

    if (worksheet.topic === "calculation") return <FractionCalculationView
        worksheet={worksheet} answers={answers} onAnswerChange={setAnswer} readOnly={readOnly}
        showAutoCheck={showAutoCheck} printMode={printMode} showIdentityFields={showIdentityFields}
        showAnswerKey={!!shouldShowAnswerKey} printRef={printRef} embedded={variant === "embedded"}
        showSummary={showSummary} feedbackRequest={feedbackRequest}
    />;

    const printOptions = { topic: worksheet.topic, visualKinds: worksheet.visualKinds ?? Array.from(new Set(worksheet.tasks.map(task => task.visual))), showHints: shouldShowHints, denominatorMax: worksheet.denominatorRange?.max ?? Math.max(2, ...worksheet.tasks.map(task => task.fraction.denominator)) };
    const pages = printMode ? fractionVisualPrintPages(worksheet.tasks, printOptions) : [{ tasks: worksheet.tasks, startIndex: 0 }];
    if (!pages.length) pages.push({ tasks: [], startIndex: 0 });
    return (
        <div ref={printRef} className={`fraction-worksheet fraction-visual-worksheet mx-auto bg-white text-slate-900 ${printMode ? "print-root" : ""} ${variant === "embedded" ? "max-w-none" : "max-w-[980px]"}`}>
            <div className={documentView || variant === "embedded" ? "bg-white" : "rounded-lg border border-slate-200 bg-white"}>
                {pages.map(({ tasks, startIndex }, page) => <section className="fraction-visual-page" key={startIndex}>
                    {page === 0 ? <>
                <header className={`fraction-worksheet-header ${documentView || variant === "embedded" ? "pb-5" : "px-6 pt-5"}`}>
                    {variant !== "embedded" ? (
                        <div className="fraction-worksheet-brand mb-5 flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <img src="/logo321ny.png" alt={`321 ${school}`} className="h-12 w-auto shrink-0 object-contain" />
                                <div>
                                    <div className="text-lg font-extrabold">321 {school}</div>
                                    <div className="text-xs font-semibold text-slate-500">321school.com</div>
                                </div>
                            </div>
                            <span className="shrink-0 rounded-lg bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">{t ? getWorksheetLabel(t) : copy.worksheet}</span>
                        </div>
                    ) : null}
                    <h2 className="break-words text-2xl font-bold">{worksheet.title}</h2>
                    <p className="mt-2 text-sm text-slate-600"><MathText text={worksheet.instructions} /></p>
                    {showIdentityFields ? (
                        <div className="fraction-worksheet-identity mt-5 grid grid-cols-2 gap-2">
                            <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">{copy.name}:</div>
                            <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">{copy.date}:</div>
                            <div className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">{copy.classLabel}:</div>
                        </div>
                    ) : null}
                </header>
                    </> : <h2 className="fraction-visual-continuation">{worksheet.title}</h2>}
                    <div className={`fraction-worksheet-content ${documentView || variant === "embedded" ? "py-5" : "px-6 py-6"}`}>
                        {tasks.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center text-sm text-slate-500">{copy.emptyTitle}</div> : <>
                            {showAutoCheck && showSummary && !printMode ? <section ref={summaryRef} tabIndex={-1} aria-label={copy.autoSummaryTitle} className="fraction-auto-summary mb-6 scroll-mt-24 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                                <h3 className="mb-4 text-2xl font-bold">{copy.autoSummaryTitle}</h3>
                                <p className="mb-4 text-base">{copy.answered}: {worksheet.tasks.length - unansweredCount} / {worksheet.tasks.length} · {copy.correct}: {correctCount} / {worksheet.tasks.length}</p>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {[[copy.correct, correctCount], [copy.wrong, wrongCount], [copy.unanswered, unansweredCount], [copy.score, worksheet.tasks.length ? Math.round(correctCount / worksheet.tasks.length * 100) + "%" : "—"]].map(([label, value]) => <div key={label} className="rounded-xl bg-white p-4"><div className="text-sm font-semibold text-slate-600">{label}</div><div className="text-3xl font-bold sm:text-4xl">{value}</div></div>)}
                                </div>
                            </section> : null}
                            <div className="fraction-task-list grid gap-6">
                                {tasks.map((task, idx) => {
                                    const taskId = task.id || `task-${startIndex + idx}`;
                                    const studentAnswer = answers[taskId];
                                    const studentAnswerText = answerToString(studentAnswer);
                                    const result = results[startIndex + idx];
                                    const { correctAnswer, hasAnswer, isCorrect } = result;
                                    const status = !hasAnswer ? "unanswered" : isCorrect ? "correct" : "wrong";
                                    const statusLabel = !hasAnswer ? copy.unanswered : isCorrect ? copy.correct : copy.wrong;
                                    const showFeedback = showAutoCheck && !printMode;
                                    const descriptionId = feedbackId + "-" + (startIndex + idx);
                                    const feedback = showFeedback ? (
                                        <div id={descriptionId} className="mt-3 flex flex-wrap items-center justify-center gap-2 text-base font-semibold">
                                            <span>{statusLabel}</span>
                                            {!isCorrect ? <><span>{copy.correctAnswerLabel}:</span><FractionDisplay value={correctAnswer} size="sm" /></> : null}
                                            {!isCorrect && task.type === "shade_fraction" ? <FractionVisual fraction={task.fraction} visual={task.visual} language={worksheet.language} /> : null}
                                        </div>
                                    ) : null;
                                    return (
                                        <article key={taskId} role="group" aria-label={`${copy.task} ${startIndex + idx + 1}${showFeedback ? ` — ${statusLabel}` : ""}`} aria-describedby={showFeedback ? descriptionId : undefined} data-answer-status={showFeedback ? status : undefined} className={`fraction-print-task fraction-print-task-${task.type} border-b border-slate-200 pb-6 ${showFeedback ? `fraction-feedback fraction-feedback-${status}` : ""}`}>
                                            <div className="fraction-print-prompt mb-4 flex items-start gap-3">
                                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{startIndex + idx + 1}</div>
                                                <h3 className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold leading-6">
                                                    {task.type === "shade_fraction" ? <>
                                                        <MathText text={copy.shadePrompt} />
                                                        <FractionDisplay fraction={task.fraction} size="md" />
                                                    </> : <MathText text={getTaskPromptLabel(task, worksheet.language)} />}
                                                </h3>
                                            </div>
                                            <div className="fraction-print-task-layout">
                                                <div className="fraction-print-figure flex min-w-0 items-center justify-center py-3">
                                                    {task.type === "shade_fraction" && !printMode ? (
                                                        <FractionShadeInput
                                                            numerator={task.fraction.numerator}
                                                            denominator={task.fraction.denominator}
                                                            visual={task.visual}
                                                            language={worksheet.language}
                                                            value={studentAnswer}
                                                            disabled={readOnly}
                                                            onChange={(value) => setAnswer(taskId, value)}
                                                        />
                                                    ) : (
                                                        <FractionVisual
                                                            fraction={task.fraction}
                                                            shadedParts={task.type === "shade_fraction" ? 0 : task.shadedParts}
                                                            visual={task.visual}
                                                            language={worksheet.language}
                                                        />
                                                    )}
                                                </div>
                                                <div className="fraction-print-answer flex min-w-0 flex-col items-center justify-center">
                                                    {task.type === "shade_fraction" ? null : task.type === "choose_fraction" && task.options?.length ? (
                                                        <div className="fraction-print-options grid w-full grid-cols-3 gap-2">
                                                            {task.options.map((option) => (
                                                                <button key={option} type="button" disabled={readOnly || printMode}
                                                                    aria-pressed={!printMode && normalizeAnswerText(studentAnswerText) === normalizeAnswerText(option)}
                                                                    onClick={() => setAnswer(taskId, option)}
                                                                    className={`flex min-h-20 min-w-0 items-center justify-center rounded-lg border px-2 py-3 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:cursor-default ${!printMode && normalizeAnswerText(studentAnswerText) === normalizeAnswerText(option) ? showFeedback && !isCorrect ? "border-red-500 bg-red-50" : "border-emerald-500 bg-emerald-50" : "border-slate-300 bg-white hover:bg-slate-50"}`}
                                                                >
                                                                    <FractionDisplay value={option} />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : printMode ? (
                                                        <div className="fraction-blank inline-flex w-24 flex-col items-center" aria-label={answerLabel}>
                                                            <div className="h-10 w-16 rounded-lg border border-dashed border-slate-300" />
                                                            <div className="my-1.5 h-0.5 w-20 bg-slate-900" />
                                                            <div className="h-10 w-16 rounded-lg border border-dashed border-slate-300" />
                                                        </div>
                                                    ) : (
                                                        <FractionInput value={studentAnswerText} disabled={readOnly}
                                                            onChange={(value) => setAnswer(taskId, value)} label={`${copy.task} ${startIndex + idx + 1}: ${answerLabel}`} language={worksheet.language}
                                                        />
                                                    )}
                                                    {feedback}
                                                </div>
                                            </div>
                                            {shouldShowHints && task.hint ? <div className="fraction-task-hint mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-slate-700"><strong>{copy.hint}:</strong> <MathText text={task.hint} /></div> : null}
                                        </article>
                                    );
                                })}
                            </div>

                        </>}
                    </div>
                </section>)}
                <div className={`fraction-worksheet-content ${documentView || variant === "embedded" ? "" : "px-6"}`}>
                            {shouldShowAnswerKey && worksheet.tasks.length > 0 ? (
                                <section className="fraction-answer-key mt-8 border-t-2 border-slate-300 pt-6">
                                    <h3 className="mb-5 text-xl font-bold">{copy.answerKeyTitle}</h3>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {worksheet.tasks.map((task, idx) => (
                                            <div key={task.id || idx} className="flex items-center gap-4 border-b border-slate-200 pb-4">
                                                <span className="text-sm font-semibold">{copy.task} {idx + 1}</span>
                                                <FractionDisplay value={answerToString(task.answer)} size="md" />
                                                {task.type === "shade_fraction" ? <FractionVisual fraction={task.fraction} visual={task.visual} language={worksheet.language} /> : null}
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ) : null}

                </div>
            </div>
        </div>
    );
}
