"use client";

import { useId } from "react";
import { BookOpen, Check, CheckCircle2 } from "lucide-react";
import type { FamilyActivityGoal } from "@/lib/familyActivityGoal";

export default function FamilyActivityGoalProgress({ goal, status, progress, readingSteps = false }: {
    goal: FamilyActivityGoal;
    status: string;
    progress: string;
    readingSteps?: boolean;
}) {
    const titleId = useId();
    const compactSteps = goal.target > 10;
    return (
        <div className="mt-4 flex flex-col rounded-2xl bg-emerald-50 p-4 sm:p-5">
            <h3 id={titleId} className="m-0 break-words text-lg font-bold leading-snug text-emerald-950">{goal.title}</h3>
            <div className={`mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-emerald-950 ${readingSteps ? "order-last justify-center" : "justify-between"}`}>
                {!readingSteps || goal.status !== "active" ? (
                    <span className="inline-flex items-center gap-1.5">
                        {goal.status === "completed" ? <CheckCircle2 size={17} aria-hidden="true" /> : null}
                        {status}
                    </span>
                ) : null}
                <span>{progress}</span>
            </div>
            <div role="progressbar" aria-labelledby={titleId} aria-valuemin={0} aria-valuemax={goal.target}
                aria-valuenow={goal.done} aria-valuetext={progress}
                className={readingSteps ? "mt-4" : "mt-2 h-3 overflow-hidden rounded-full bg-emerald-200"}>
                {readingSteps ? (
                    <ol aria-hidden="true" className={`m-0 grid list-none p-0 ${compactSteps
                        ? "grid-cols-[repeat(auto-fill,minmax(1.125rem,1fr))] gap-1"
                        : "mx-auto max-w-80 grid-cols-5 gap-2"}`}>
                        {Array.from({ length: goal.target }, (_, index) => {
                            const done = index < goal.done;
                            const Icon = done ? Check : BookOpen;
                            return (
                                <li key={index} className={`grid aspect-square w-full place-items-center justify-self-center rounded-full
                                    ${compactSteps ? "max-w-6" : "max-w-12"}
                                    ${done ? "bg-emerald-200 text-emerald-900" : "bg-white text-sky-900"}`}>
                                    <Icon aria-hidden="true" size={compactSteps ? 14 : 20} strokeWidth={done ? 2.8 : 2} />
                                </li>
                            );
                        })}
                    </ol>
                ) : (
                    <div className="h-full rounded-full bg-emerald-700" style={{ width: `${goal.done / goal.target * 100}%` }} />
                )}
            </div>
        </div>
    );
}
