"use client";

import { useId } from "react";
import { CheckCircle2 } from "lucide-react";
import type { FamilyActivityGoal } from "@/lib/familyActivityGoal";

export default function FamilyActivityGoalProgress({ goal, status, progress }: {
    goal: FamilyActivityGoal;
    status: string;
    progress: string;
}) {
    const titleId = useId();
    return (
        <div className="mt-4 rounded-2xl bg-emerald-50 p-4 sm:p-5">
            <h3 id={titleId} className="m-0 break-words text-lg font-bold leading-snug text-emerald-950">{goal.title}</h3>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-emerald-950">
                <span className="inline-flex items-center gap-1.5">
                    {goal.status === "completed" ? <CheckCircle2 size={17} aria-hidden="true" /> : null}
                    {status}
                </span>
                <span>{progress}</span>
            </div>
            <div role="progressbar" aria-labelledby={titleId} aria-valuemin={0} aria-valuemax={goal.target}
                aria-valuenow={goal.done} aria-valuetext={progress} className="mt-2 h-3 overflow-hidden rounded-full bg-emerald-200">
                <div className="h-full rounded-full bg-emerald-700" style={{ width: `${goal.done / goal.target * 100}%` }} />
            </div>
        </div>
    );
}
