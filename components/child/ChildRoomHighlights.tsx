"use client";

import { ArrowRight, BookOpen, Mail, Medal, Target } from "lucide-react";
import type { User } from "firebase/auth";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { familyActivityGoalApi, type FamilyActivityGoal } from "@/lib/familyActivityGoal";
import type { FamilyJointGoal } from "@/lib/familyJointGoal";
import type { FamilyGreetingSummary } from "@/lib/familyDevice";
import type { FamilyGoalProgress } from "@/lib/parentGoals";
import ChildRoomWins, { type RoomWin } from "./ChildRoomWins";
import FamilyGreetingHistory from "./FamilyGreetingHistory";

type RoomGoal = { title: string; done: number; target: number; pending?: boolean };
type HighlightLink = { title: string; href: string };
type GoalHighlights = { personal?: FamilyActivityGoal | null; shared?: FamilyJointGoal | null; failed?: boolean };

function useGoalHighlights(spaceId: string, enabled: boolean, parent?: User) {
    const [goals, setGoals] = useState<GoalHighlights | null>(null);
    useEffect(() => {
        if (!enabled) return;
        let request: AbortController | undefined;
        async function load() {
            request?.abort();
            const controller = new AbortController();
            request = controller;
            async function read<T>(kind: "personal-goal" | "joint-goal", headers?: HeadersInit): Promise<T | null> {
                const res = await fetch(familyActivityGoalApi(spaceId, !!parent, kind), {
                    headers, cache: "no-store", signal: controller.signal,
                });
                if (!res.ok) throw new Error("Goal unavailable");
                return ((await res.json()) as { goal: T | null }).goal;
            }
            try {
                const headers = parent ? { Authorization: "Bearer " + await parent.getIdToken() } : undefined;
                const [personal, shared] = await Promise.allSettled([
                    read<FamilyActivityGoal>("personal-goal", headers),
                    read<FamilyJointGoal>("joint-goal", headers),
                ]);
                if (!controller.signal.aborted) {
                    setGoals({
                        personal: personal.status === "fulfilled" ? personal.value : undefined,
                        shared: shared.status === "fulfilled" ? shared.value : undefined,
                        failed: personal.status === "rejected" || shared.status === "rejected",
                    });
                }
            } catch {
                if (!controller.signal.aborted) setGoals({ failed: true });
            }
        }
        void load();
        window.addEventListener("focus", load);
        return () => {
            window.removeEventListener("focus", load);
            request?.abort();
        };
    }, [enabled, parent, spaceId]);
    return goals;
}

function GoalLink({ goal, href, label }: { goal: RoomGoal | null; href: string; label: string }) {
    const t = useTranslations("childSpace.home");
    return (
        <Link href={href} className="flex min-h-14 items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-3 py-3 text-sky-950 no-underline hover:bg-sky-100 sm:px-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white"><Target aria-hidden="true" size={22} /></span>
            <span className="min-w-0 flex-1">
                <span className="block break-words font-bold">{goal?.title ?? label}</span>
                {goal ? (
                    <>
                        <span className="block text-sm">{t("steps", { done: Math.min(goal.done, goal.target), target: goal.target })}</span>
                        {goal.pending ? <span className="block text-sm">{t("waiting")}</span> : null}
                        <progress className="mt-1 block h-2 w-full accent-sky-700" aria-label={goal.title} value={Math.min(goal.done, goal.target)} max={goal.target} />
                    </>
                ) : null}
            </span>
            <ArrowRight aria-hidden="true" className="shrink-0" size={18} />
        </Link>
    );
}

export default function ChildRoomHighlights({
    spaceId, spaceTitle, view, activityGoals, parent, assignedGoal, completedGoals, next, greeting, earlierGreetings,
    goalsHref, winsHref,
}: {
    spaceId: string;
    spaceTitle: string;
    view: "home" | "wins";
    activityGoals: boolean;
    parent?: User;
    assignedGoal: RoomGoal | null;
    completedGoals: FamilyGoalProgress[];
    next: (HighlightLink & { draft: boolean }) | null;
    greeting: (HighlightLink & { unread: boolean }) | null;
    earlierGreetings: FamilyGreetingSummary[];
    goalsHref: string;
    winsHref: string;
}) {
    const t = useTranslations("childSpace.home");
    const personalCopy = useTranslations("childSpace.personalGoal");
    const activity = useGoalHighlights(spaceId, activityGoals, parent);
    const personal = activity?.personal;
    const shared = activity?.shared;
    const goal: RoomGoal | null = personal?.status === "active" ? personal
        : shared?.status === "active" ? { ...shared, pending: shared.registration?.status === "pending" }
        : assignedGoal;
    const goalLabel = !parent && personal === null ? personalCopy("create") : t("goals");
    const wins: RoomWin[] = [];
    if (personal?.status === "completed") wins.push({ id: "personal", kind: "personal", title: personal.title });
    if (shared?.status === "completed") wins.push({ id: "shared", kind: "shared", title: shared.title });
    wins.push(...completedGoals.map(({ id, data }): RoomWin => ({
        id: "assigned/" + id, kind: "assigned", title: data.title, reward: data.reward, rewardGiven: !!data.rewardGivenAt,
    })));

    if (view === "wins") {
        return <ChildRoomWins wins={wins} roomTitle={spaceTitle} goalsHref={goalsHref} loading={activityGoals && !activity} incomplete={activity?.failed ?? false} />;
    }

    const hasGreetings = Boolean(greeting) || earlierGreetings.length > 0;
    return (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 sm:gap-4">
            {next || !hasGreetings ? <section aria-label={t("nextTitle")} className="flex min-w-0 flex-col justify-center rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm sm:col-span-2 sm:p-5">
                <div className="flex items-start gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-900"><BookOpen aria-hidden="true" size={22} /></span>
                    <div className="min-w-0">
                        {next ? <p className="m-0 text-sm font-bold text-emerald-900">{t("nextTitle")}</p> : null}
                        <h2 className="m-0 mt-0.5 break-words text-xl font-black leading-snug text-slate-950 sm:text-2xl">{next?.title ?? t("allSet")}</h2>
                    </div>
                </div>
                {next ? (
                    <Link href={next.href} className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-center font-extrabold text-white no-underline hover:bg-emerald-900 sm:self-start">
                        {t(next.draft ? "resume" : "openAssignment")} <ArrowRight aria-hidden="true" size={18} />
                    </Link>
                ) : null}
            </section> : null}
            {hasGreetings ? (
                <div className="grid min-w-0 gap-2 sm:col-span-2">
                    {greeting ? <Link href={greeting.href} className="flex min-h-14 items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-950 no-underline hover:bg-amber-100 sm:px-4">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white"><Mail aria-hidden="true" size={21} /></span>
                        <span className="min-w-0 flex-1">
                            <span className="block font-bold">{t(greeting.unread ? "newGreeting" : "greeting")}</span>
                            <span className="block break-words text-sm">{greeting.title}</span>
                        </span>
                        <ArrowRight aria-hidden="true" className="shrink-0" size={18} />
                    </Link> : null}
                    {earlierGreetings.length > 0 ? <FamilyGreetingHistory key={spaceId} spaceId={spaceId} greetings={earlierGreetings} /> : null}
                </div>
            ) : null}
            <GoalLink goal={goal} href={goalsHref} label={goalLabel} />
            <Link href={winsHref} className="flex min-h-14 items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-3 font-bold text-violet-950 no-underline hover:bg-violet-100 sm:px-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white"><Medal aria-hidden="true" size={23} /></span>
                <span className="min-w-0 flex-1">{t("wins")}</span>
                <ArrowRight aria-hidden="true" className="shrink-0" size={18} />
            </Link>
        </div>
    );
}
