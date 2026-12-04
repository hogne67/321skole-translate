"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { Plus, Target } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import FamilyActivityGoalProgress from "./FamilyActivityGoalProgress";
import { familyActivityGoalApi, FAMILY_GOAL_TARGET_LIMIT, FAMILY_GOAL_TITLE_LIMIT } from "@/lib/familyActivityGoal";
import type { FamilyPersonalGoal as PersonalGoal, PersonalGoalChange } from "@/lib/familyPersonalGoal";

type GoalState =
    | { status: "loading" | "error" }
    | { status: "ready"; goal: PersonalGoal | null };
type Draft = { original: PersonalGoal | null; title: string; target: string; reading: boolean };
type Notice = "saved" | "recorded" | "celebrate" | "endedNotice" | "conflict" | "saveFailed" | "titleRequired";

const buttonHeight = "min-h-11";
const inputStyle = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";

export default function FamilyPersonalGoal({ spaceId, parent }: { spaceId: string; parent?: User }) {
    const t = useTranslations("childSpace.personalGoal");
    const sectionId = useId();
    const heading = useRef<HTMLHeadingElement>(null);
    const titleInput = useRef<HTMLInputElement>(null);
    const confirmButton = useRef<HTMLButtonElement>(null);
    const readRequest = useRef<AbortController | null>(null);
    const writeRequest = useRef<AbortController | null>(null);
    const [state, setState] = useState<GoalState>({ status: "loading" });
    const [draft, setDraft] = useState<Draft | null>(null);
    const [endRevision, setEndRevision] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<Notice | null>(null);
    const url = familyActivityGoalApi(spaceId, !!parent, "personal-goal");

    const loadGoal = useCallback(async () => {
        if (writeRequest.current) return;
        readRequest.current?.abort();
        const controller = new AbortController();
        readRequest.current = controller;
        try {
            const headers = parent ? { Authorization: "Bearer " + await parent.getIdToken() } : undefined;
            const response = await fetch(url, { headers, cache: "no-store", signal: controller.signal });
            if (!response.ok) throw new Error();
            const { goal }: { goal: PersonalGoal | null } = await response.json();
            if (!controller.signal.aborted) setState({ status: "ready", goal });
        } catch {
            if (!controller.signal.aborted) {
                setState({ status: "error" });
                setDraft(null);
                setEndRevision(null);
                setNotice(null);
            }
        }
    }, [parent, url]);

    useEffect(() => {
        void loadGoal();
        window.addEventListener("focus", loadGoal);
        return () => {
            window.removeEventListener("focus", loadGoal);
            readRequest.current?.abort();
            writeRequest.current?.abort();
        };
    }, [loadGoal]);

    const drafting = draft !== null;
    const confirmingEnd = endRevision !== null;
    useEffect(() => {
        if (drafting) titleInput.current?.focus();
        if (confirmingEnd) confirmButton.current?.focus();
    }, [drafting, confirmingEnd]);

    async function save(change: PersonalGoalChange, doneNotice: Notice) {
        if (parent || writeRequest.current) return;
        readRequest.current?.abort();
        const controller = new AbortController();
        writeRequest.current = controller;
        setSaving(true);
        setNotice(null);
        try {
            const response = await fetch(url, {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
                signal: controller.signal,
            });
            const result: { goal: PersonalGoal | null; error?: string } = await response.json();
            if (controller.signal.aborted) return;
            if (response.status === 401 || response.status === 403 || response.status === 404) {
                setState({ status: "error" });
                setDraft(null);
                setEndRevision(null);
                return;
            }
            if (response.ok || (response.status === 409 && result.error === "goal_conflict")) {
                const completedByRecording = change.action === "record" && result.goal?.status === "completed";
                setState({ status: "ready", goal: result.goal });
                setNotice(response.ok ? (completedByRecording ? "celebrate" : doneNotice) : "conflict");
                setDraft(null);
                setEndRevision(null);
                if (change.action !== "record" || !response.ok || completedByRecording) heading.current?.focus();
            } else {
                setNotice("saveFailed");
            }
        } catch {
            if (!controller.signal.aborted) setNotice("saveFailed");
        } finally {
            writeRequest.current = null;
            if (!controller.signal.aborted) setSaving(false);
        }
    }

    const goal = state.status === "ready" ? state.goal : null;
    const active = goal?.status === "active";
    const recordingReading = active && goal.reading === true && goal.done < goal.target;
    const headingText = t(parent ? "parentHeading" : "childHeading");

    function openDraft() {
        setNotice(null);
        setDraft({
            original: goal,
            title: active ? goal.title : "",
            target: active ? String(goal.target) : "1",
            reading: active && goal.reading === true,
        });
    }

    function submitDraft(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!draft) return;
        const details = {
            title: draft.title.trim(),
            target: Number(draft.target),
            ...(draft.reading || draft.original?.reading ? { reading: draft.reading } : {}),
        };
        if (!details.title) {
            setNotice("titleRequired");
            titleInput.current?.focus();
            return;
        }
        const original = draft.original;
        if (original?.status === "active") {
            void save({ ...details, action: "edit", revision: original.revision }, "saved");
        } else {
            void save({ ...details, action: "create", revision: original?.revision ?? null }, "saved");
        }
    }

    return (
        <section aria-labelledby={sectionId} className="min-w-0 rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 ref={heading} id={sectionId} tabIndex={-1} className="m-0 flex items-center gap-2 text-xl font-extrabold text-emerald-950">
                <Target size={22} aria-hidden="true" className="text-emerald-700" />
                {headingText}
            </h2>

            {state.status === "loading" ? <p role="status" className="mb-0 mt-3 text-sm text-slate-700">{t("loading")}</p> : null}
            {state.status === "error" ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p role="alert" className="m-0 text-sm text-rose-800">{t("readFailed")}</p>
                    <Button type="button" className={buttonHeight} onClick={loadGoal}>{t("retry")}</Button>
                </div>
            ) : null}

            {goal ? (
                <FamilyActivityGoalProgress
                    goal={goal}
                    status={t(goal.status)}
                    progress={t(goal.reading ? "readingProgress" : "progress", { done: goal.done, target: goal.target })}
                    readingSteps={goal.reading}
                />
            ) : null}

            {state.status === "ready" && !goal && !draft ? (
                <p className="mb-0 mt-3 text-sm leading-6 text-slate-700">{t(parent ? "parentEmpty" : "childEmpty")}</p>
            ) : null}

            {!parent && state.status === "ready" && !draft && !endRevision ? (
                <div className="mt-4 flex flex-wrap gap-2">
                    {active ? (
                        <>
                            <Button type="button" variant="primary"
                                className={recordingReading ? "min-h-12 w-full gap-2 !border-emerald-800 !bg-emerald-800 !text-base hover:!bg-emerald-900 sm:w-auto" : buttonHeight}
                                disabled={saving} onClick={(event) => {
                                if (event.detail > 1) return;
                                const revision = goal.revision;
                                if (goal.done === goal.target) void save({ action: "complete", revision }, "celebrate");
                                else void save({ action: "record", revision }, "recorded");
                            }}>
                                {recordingReading ? <Plus size={18} aria-hidden="true" /> : null}
                                {t(goal.done === goal.target ? "complete" : recordingReading ? "recordReading" : "record")}
                            </Button>
                            <Button type="button" className={buttonHeight} disabled={saving} onClick={openDraft}>{t("edit")}</Button>
                            <Button type="button" className={buttonHeight} disabled={saving} onClick={() => {
                                setNotice(null);
                                setEndRevision(goal.revision);
                            }}>{t("end")}</Button>
                        </>
                    ) : (
                        <Button type="button" variant="primary" className={buttonHeight} onClick={openDraft}>{t(goal ? "newGoal" : "create")}</Button>
                    )}
                </div>
            ) : null}

            {draft ? (
                <form className="mt-4" onSubmit={submitDraft}>
                    <fieldset className="m-0 min-w-0 space-y-3 border-0 p-0" disabled={saving}>
                        <div>
                            <label htmlFor={sectionId + "-title"} className="mb-1 block text-sm font-bold text-slate-800">{t("titleLabel")}</label>
                            <input ref={titleInput} id={sectionId + "-title"} className={inputStyle} value={draft.title}
                                placeholder={t("titlePlaceholder")} maxLength={FAMILY_GOAL_TITLE_LIMIT} required
                                aria-describedby={sectionId + "-sharing"}
                                onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
                            <p id={sectionId + "-sharing"} className="mb-0 mt-1.5 text-sm text-slate-600">{t("sharingHint")}</p>
                            {draft.original && draft.original.status !== "active" ? (
                                <p className="mb-0 mt-1.5 text-sm text-slate-600">{t("replaceHint")}</p>
                            ) : null}
                        </div>
                        <label className="flex min-h-11 items-center gap-2.5 text-sm font-bold text-slate-800">
                            <input type="checkbox" className="size-5 shrink-0 accent-emerald-700" checked={draft.reading}
                                onChange={(event) => setDraft({ ...draft, reading: event.target.checked })} />
                            {t("readingGoal")}
                        </label>
                        <div className="max-w-40">
                            <label htmlFor={sectionId + "-target"} className="mb-1 block text-sm font-bold text-slate-800">
                                {t(draft.reading ? "readingTargetLabel" : "targetLabel")}
                            </label>
                            <input id={sectionId + "-target"} className={inputStyle} type="number" inputMode="numeric" required
                                min={draft.original?.status === "active" ? Math.max(1, draft.original.done) : 1}
                                max={FAMILY_GOAL_TARGET_LIMIT} value={draft.target}
                                onChange={(event) => setDraft({ ...draft, target: event.target.value })} />
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" variant="primary" className={buttonHeight}>{t(saving ? "saving" : "save")}</Button>
                            <Button type="button" className={buttonHeight} onClick={() => {
                                setDraft(null);
                                setNotice(null);
                                heading.current?.focus();
                            }}>{t("cancel")}</Button>
                        </div>
                    </fieldset>
                </form>
            ) : null}

            {endRevision ? (
                <div className="mt-4 rounded-xl border border-slate-200 p-3">
                    <p id={sectionId + "-end"} className="m-0 text-sm text-slate-800">{t("confirmEnd")}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Button ref={confirmButton} type="button" className={buttonHeight} disabled={saving} onClick={() => {
                            setEndRevision(null);
                            setNotice(null);
                            heading.current?.focus();
                        }}>{t("keep")}</Button>
                        <Button type="button" className={buttonHeight} disabled={saving} aria-describedby={sectionId + "-end"}
                            onClick={() => void save({ action: "end", revision: endRevision }, "endedNotice")}>{t("end")}</Button>
                    </div>
                </div>
            ) : null}

            {notice && state.status === "ready" ? (
                notice === "conflict" || notice === "saveFailed" || notice === "titleRequired"
                    ? <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-rose-800">{t(notice)}</p>
                    : <p role="status" className="mb-0 mt-3 text-sm font-semibold text-emerald-800">{t(notice)}</p>
            ) : null}
        </section>
    );
}
