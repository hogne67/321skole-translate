"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { Handshake } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { familyActivityGoalApi, FAMILY_GOAL_TARGET_LIMIT, FAMILY_GOAL_TITLE_LIMIT } from "@/lib/familyActivityGoal";
import type {
    ChildJointGoalChange, FamilyJointGoal as JointGoal, FamilyJointGoalMode, ParentJointGoalChange,
} from "@/lib/familyJointGoal";
import FamilyActivityGoalProgress from "./FamilyActivityGoalProgress";

type GoalState = { status: "loading" | "error" } | { status: "ready"; goal: JointGoal | null };
type GoalEditor =
    | { action: "create"; revision: string | null; title: string; target: string; mode: FamilyJointGoalMode }
    | { action: "end"; revision: string };
type Notice = "created" | "conflict" | "saveFailed" | "titleRequired";

const buttonHeight = "min-h-11";
const inputStyle = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900";

export default function FamilyJointGoal({ spaceId, parent, preview = false }: {
    spaceId: string;
    parent?: User;
    preview?: boolean;
}) {
    const t = useTranslations("childSpace.jointGoal");
    const sectionId = useId();
    const heading = useRef<HTMLHeadingElement>(null);
    const titleInput = useRef<HTMLInputElement>(null);
    const keepButton = useRef<HTMLButtonElement>(null);
    const readRequest = useRef<AbortController | null>(null);
    const writeRequest = useRef<AbortController | null>(null);
    const [state, setState] = useState<GoalState>({ status: "loading" });
    const [editor, setEditor] = useState<GoalEditor | null>(null);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<Notice | null>(null);
    const url = familyActivityGoalApi(spaceId, !!parent, "joint-goal");
    const canManage = !!parent && !preview;

    const loadGoal = useCallback(async () => {
        if (writeRequest.current) return;
        readRequest.current?.abort();
        const controller = new AbortController();
        readRequest.current = controller;
        try {
            const headers = parent ? { Authorization: "Bearer " + await parent.getIdToken() } : undefined;
            const response = await fetch(url, { headers, cache: "no-store", signal: controller.signal });
            if (!response.ok) throw new Error();
            const { goal }: { goal: JointGoal | null } = await response.json();
            if (!controller.signal.aborted) setState({ status: "ready", goal });
        } catch {
            if (!controller.signal.aborted) {
                setState({ status: "error" });
                setEditor(null);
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

    const editorAction = editor?.action;
    useEffect(() => {
        if (editorAction === "create") titleInput.current?.focus();
        if (editorAction === "end") keepButton.current?.focus();
    }, [editorAction]);

    function closeEditor() {
        setEditor(null);
        setNotice(null);
        heading.current?.focus();
    }

    async function save(change: ParentJointGoalChange | ChildJointGoalChange) {
        if (preview || writeRequest.current) return;
        readRequest.current?.abort();
        const controller = new AbortController();
        writeRequest.current = controller;
        setSaving(true);
        setNotice(null);
        try {
            const headers: Record<string, string> = { "Content-Type": "application/json" };
            if (parent) headers.Authorization = "Bearer " + await parent.getIdToken();
            const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(change), signal: controller.signal });
            const result: { goal: JointGoal | null; error?: string } = await response.json();
            if (controller.signal.aborted) return;
            if (response.status === 401 || response.status === 403 || response.status === 404) {
                setState({ status: "error" });
                setEditor(null);
            } else if (response.ok || (response.status === 409 && result.error === "goal_conflict")) {
                setState({ status: "ready", goal: result.goal });
                setEditor(null);
                setNotice(response.ok ? (change.action === "create" ? "created" : null) : "conflict");
                heading.current?.focus();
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

    function submitGoal(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (editor?.action !== "create") return;
        const title = editor.title.trim();
        if (!title) {
            setNotice("titleRequired");
            titleInput.current?.focus();
            return;
        }
        void save({ action: "create", revision: editor.revision, title, target: Number(editor.target), mode: editor.mode });
    }

    const goal = state.status === "ready" ? state.goal : null;
    const automatic = goal?.mode === "assignments";
    const registration = goal?.registration;
    const pending = registration?.status === "pending";

    return (
        <section aria-labelledby={sectionId} className="min-w-0 rounded-3xl border border-sky-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 ref={heading} id={sectionId} tabIndex={-1} className="m-0 flex w-fit items-center gap-2 rounded-sm text-xl font-extrabold text-sky-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-700">
                    <Handshake size={22} className="text-sky-700" aria-hidden="true" />
                    {t("heading")}
                </h2>
                {state.status === "ready" && !editor ? (
                    <Button type="button" variant="ghost" className={buttonHeight} disabled={saving} onClick={loadGoal}>{t("refresh")}</Button>
                ) : null}
            </div>

            {state.status === "loading" ? <p role="status" className="mb-0 mt-3 text-sm text-slate-700">{t("loading")}</p> : null}
            {state.status === "error" ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p role="alert" className="m-0 text-sm text-rose-800">{t("readFailed")}</p>
                    <Button type="button" className={buttonHeight} onClick={loadGoal}>{t("retry")}</Button>
                </div>
            ) : null}

            {goal ? <FamilyActivityGoalProgress goal={goal} status={t(goal.status)}
                progress={t(automatic ? "assignmentProgress" : "progress", { done: goal.done, target: goal.target })} /> : null}
            {automatic ? (
                <div className="mt-3 text-sm leading-5 text-slate-700">
                    <p className="m-0 font-bold">{t("assignmentsMode")}</p>
                    <p className="mb-0 mt-1">{t("assignmentScope")}</p>
                </div>
            ) : null}
            {state.status === "ready" && !goal && !editor ? (
                <p className="mb-0 mt-2 text-sm leading-6 text-slate-700">{t(canManage ? "parentEmpty" : "childEmpty")}</p>
            ) : null}

            <div role="status" aria-atomic="true">
                {pending ? (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
                        <p className="m-0 text-sm font-bold">{t("pending")}</p>
                        <p className="mb-0 mt-1 text-sm leading-5">{t(canManage ? "parentPending" : "childPending")}</p>
                    </div>
                ) : registration ? (
                    <p className="mb-0 mt-3 text-sm font-semibold text-slate-700">{t(registration.status === "confirmed" ? "confirmed" : "rejected")}</p>
                ) : null}
            </div>

            {goal?.status === "active" && !editor ? (
                canManage ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                        {pending ? (
                            <>
                                <Button type="button" variant="primary" className={buttonHeight} disabled={saving}
                                    onClick={() => void save({ action: "confirm", revision: goal.revision, registrationId: registration.id })}>{t("confirm")}</Button>
                                <Button type="button" className={buttonHeight} disabled={saving}
                                    onClick={() => void save({ action: "reject", revision: goal.revision, registrationId: registration.id })}>{t("reject")}</Button>
                            </>
                        ) : (
                            <Button type="button" className={buttonHeight} disabled={saving} onClick={() => {
                                setNotice(null);
                                setEditor({ action: "end", revision: goal.revision });
                            }}>{t("end")}</Button>
                        )}
                    </div>
                ) : !parent && !preview && !automatic && !pending ? (
                    <Button type="button" variant="primary" className={buttonHeight + " mt-4"} disabled={saving}
                        onClick={() => void save({ action: "record", revision: goal.revision })}>{t("record")}</Button>
                ) : null
            ) : null}

            {canManage && state.status === "ready" && goal?.status !== "active" && !editor ? (
                <Button type="button" variant="primary" className={buttonHeight + " mt-4"} disabled={saving} onClick={() => {
                    setNotice(null);
                    setEditor({ action: "create", revision: goal?.revision ?? null, title: "", target: "3", mode: "manual" });
                }}>{t(goal ? "newGoal" : "create")}</Button>
            ) : null}

            {editor?.action === "create" ? (
                <form className="mt-4" onSubmit={submitGoal}>
                    <fieldset className="m-0 min-w-0 space-y-3 border-0 p-0" disabled={saving}>
                        <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={sectionId + "-mode"}>
                            <legend className="mb-1 text-sm font-bold text-slate-800">{t("modeLabel")}</legend>
                            <div className="flex flex-wrap gap-2">
                                {(["manual", "assignments"] as const).map((mode) => (
                                    <label key={mode} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-900">
                                        <input type="radio" name={sectionId + "-progress-mode"} value={mode}
                                            className="h-4 w-4 shrink-0 accent-emerald-800" checked={editor.mode === mode}
                                            onChange={() => setEditor({ ...editor, mode })} />
                                        {t(mode === "manual" ? "manualMode" : "assignmentsMode")}
                                    </label>
                                ))}
                            </div>
                            <p id={sectionId + "-mode"} className="mb-0 mt-1.5 text-sm leading-5 text-slate-600">
                                {t(editor.mode === "assignments" ? "assignmentScope" : "manualScope")}
                            </p>
                        </fieldset>
                        <div>
                            <label htmlFor={sectionId + "-title"} className="mb-1 block text-sm font-bold text-slate-800">
                                {t(editor.mode === "assignments" ? "assignmentTitle" : "titleLabel")}
                            </label>
                            <input ref={titleInput} id={sectionId + "-title"} className={inputStyle} value={editor.title}
                                placeholder={t(editor.mode === "assignments" ? "assignmentPlaceholder" : "titlePlaceholder")}
                                maxLength={FAMILY_GOAL_TITLE_LIMIT} required
                                onChange={(event) => setEditor({ ...editor, title: event.target.value })} />
                            {editor.revision ? <p className="mb-0 mt-1.5 text-sm text-slate-600">{t("replaceHint")}</p> : null}
                        </div>
                        <div className="max-w-40">
                            <label htmlFor={sectionId + "-target"} className="mb-1 block text-sm font-bold text-slate-800">
                                {t(editor.mode === "assignments" ? "assignmentTarget" : "targetLabel")}
                            </label>
                            <input id={sectionId + "-target"} className={inputStyle} type="number" inputMode="numeric" required min={1}
                                max={FAMILY_GOAL_TARGET_LIMIT} value={editor.target}
                                onChange={(event) => setEditor({ ...editor, target: event.target.value })} />
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" variant="primary" className={buttonHeight}>{t(saving ? "saving" : "save")}</Button>
                            <Button type="button" className={buttonHeight} onClick={closeEditor}>{t("cancel")}</Button>
                        </div>
                    </fieldset>
                </form>
            ) : null}

            {editor?.action === "end" ? (
                <div className="mt-4 rounded-xl border border-slate-200 p-3">
                    <p id={sectionId + "-end"} className="m-0 text-sm text-slate-800">{t("confirmEnd")}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Button ref={keepButton} type="button" className={buttonHeight} disabled={saving} onClick={closeEditor}>{t("keep")}</Button>
                        <Button type="button" className={buttonHeight} disabled={saving} aria-describedby={sectionId + "-end"}
                            onClick={() => void save({ action: "end", revision: editor.revision })}>{t("end")}</Button>
                    </div>
                </div>
            ) : null}

            {notice === "created" ? <p role="status" className="mb-0 mt-3 text-sm font-semibold text-emerald-800">{t(notice)}</p> : null}
            {notice && notice !== "created" ? <p role="alert" className="mb-0 mt-3 text-sm font-semibold text-rose-800">{t(notice)}</p> : null}
        </section>
    );
}
