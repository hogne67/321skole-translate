"use client";

import type { ReactNode, Ref } from "react";
import type { AutoGrade, AutoGradeEntry } from "@/app/[locale]/(app)/student/spaces/[spaceId]/assignments/[assignmentId]/types";

export type ArithmeticFeedbackLabels = {
  title: string; correct: string; correctTask: string; wrong: string; unanswered: string; score: string; correctAnswer: string;
};

export function ArithmeticFeedbackSummary({ grade, labels, summaryRef }: {
  grade: AutoGrade; labels: ArithmeticFeedbackLabels; summaryRef?: Ref<HTMLElement>;
}) {
  const cards = [
    [labels.correct, grade.correctAuto, "text-emerald-800"],
    [labels.wrong, grade.wrongAuto, "text-rose-800"],
    [labels.unanswered, grade.unansweredAuto, "text-amber-800"],
    [labels.score, grade.percentAuto === null ? "—" : `${grade.percentAuto}%`, "text-slate-950"],
  ];
  return (
    <section ref={summaryRef} tabIndex={-1} aria-label={labels.title}
      className="mb-6 scroll-mt-24 rounded-2xl border border-blue-200 bg-blue-50 p-4 outline-none focus-visible:ring-4 focus-visible:ring-blue-300 sm:p-5">
      <h3 className="mb-4 text-2xl font-black text-slate-950">{labels.title}</h3>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([label, value, tone]) => <div key={label} className="rounded-xl bg-white p-3 text-center sm:p-4">
          <dt className="text-sm font-bold text-slate-600">{label}</dt>
          <dd className={`mt-1 text-3xl font-black sm:text-4xl ${tone}`}>{value}</dd>
        </div>)}
      </dl>
    </section>
  );
}

export function ArithmeticTaskFeedback({ result, labels, taskLabel, children }: {
  result?: AutoGradeEntry; labels: ArithmeticFeedbackLabels; taskLabel: string; children: ReactNode;
}) {
  if (!result) return <>{children}</>;
  const state = result.isCorrect ? "correct" : result.studentAnswer == null ? "unanswered" : "wrong";
  const stateLabel = state === "correct" ? labels.correctTask : labels[state];
  const tone = state === "correct" ? "border-emerald-600 bg-emerald-50 text-emerald-900"
    : state === "wrong" ? "border-rose-600 bg-rose-50 text-rose-900" : "border-amber-500 bg-amber-50 text-amber-900";
  return <div role="group" aria-label={`${taskLabel}: ${stateLabel}`} data-answer-status={state}
    className={`rounded-2xl border-2 p-1 ${tone}`}>
    {children}
    <p className="px-3 py-2 text-sm font-bold">
      <span aria-hidden="true">{state === "correct" ? "✓ " : state === "wrong" ? "✕ " : "○ "}</span>
      {stateLabel}
      {state !== "correct" ? <span className="ml-2 font-semibold">{labels.correctAnswer}: {String(result.correctAnswer)}</span> : null}
    </p>
  </div>;
}
