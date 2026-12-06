"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { useTranslations } from "next-intl";

type Policy = {
  pupilHelpDisabled: boolean;
  teacherFeedbackDisabled: boolean | null;
};

type SavedSettings = {
  policy: Policy;
  canEdit: boolean;
  version: number;
};

type AccessError = "unauthorized" | "forbidden";
type SaveNotice = AccessError | "saveFailed" | "conflict" | "saved";

function responseAccessError(status: number): AccessError | null {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  return null;
}

async function readSettings(response: Response, schoolId: string): Promise<SavedSettings> {
  const data = await response.json() as Partial<SavedSettings> & { ok?: boolean; schoolId?: string };
  if (!response.ok || data?.ok !== true || data.schoolId !== schoolId
    || typeof data.canEdit !== "boolean" || typeof data.version !== "number"
    || !Number.isSafeInteger(data.version) || data.version < 0
    || typeof data.policy?.pupilHelpDisabled !== "boolean"
    || (data.policy.teacherFeedbackDisabled !== null && typeof data.policy.teacherFeedbackDisabled !== "boolean")) {
    throw new Error("Invalid school AI settings");
  }
  return { policy: data.policy, canEdit: data.canEdit, version: data.version };
}

export default function SchoolAiSettings({ schoolId, user }: { schoolId: string; user: User }) {
  const t = useTranslations("schoolAdmin.aiSettings");
  const endpoint = `/api/schools/${encodeURIComponent(schoolId)}/ai-policy`;
  const [saved, setSaved] = useState<SavedSettings | null>(null);
  const [draft, setDraft] = useState<Policy | null>(null);
  const [loadError, setLoadError] = useState<AccessError | "loadFailed" | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<SaveNotice | null>(null);
  const changed = saved && draft && (draft.pupilHelpDisabled !== saved.policy.pupilHelpDisabled
    || draft.teacherFeedbackDisabled !== saved.policy.teacherFeedbackDisabled);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const token = await user.getIdToken();
        const response = await fetch(endpoint, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const accessError = responseAccessError(response.status);
        if (accessError) {
          if (!controller.signal.aborted) setLoadError(accessError);
          return;
        }
        const settings = await readSettings(response, schoolId);
        if (!controller.signal.aborted) {
          setSaved(settings);
          setDraft(settings.policy);
        }
      } catch {
        if (!controller.signal.aborted) setLoadError("loadFailed");
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, loadAttempt, schoolId, user]);

  function reload() {
    setSaved(null);
    setDraft(null);
    setLoadError(null);
    setLoadAttempt(value => value + 1);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !saved?.canEdit || !draft || !changed) return;
    const changes = {
      expectedVersion: saved.version,
      ...(draft.pupilHelpDisabled !== saved.policy.pupilHelpDisabled
        ? { pupilHelpDisabled: draft.pupilHelpDisabled } : {}),
      ...(draft.teacherFeedbackDisabled !== null && draft.teacherFeedbackDisabled !== saved.policy.teacherFeedbackDisabled
        ? { teacherFeedbackDisabled: draft.teacherFeedbackDisabled } : {}),
    };
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify(changes),
      });
      const accessError = responseAccessError(response.status);
      if (accessError) {
        setNotice(accessError);
        return;
      }
      if (response.status === 409) {
        setNotice("conflict");
        reload();
        return;
      }
      const settings = await readSettings(response, schoolId);
      setSaved(settings);
      setDraft(settings.policy);
      setNotice("saved");
    } catch {
      setNotice("saveFailed");
    } finally {
      setBusy(false);
    }
  }

  const selectClass = "mt-1 min-h-11 w-full min-w-0 rounded-lg border border-solid border-slate-300 bg-white px-3 py-2 text-sm text-slate-950";
  return (
    <>
      <h2 id="school-ai-settings-title" className="m-0 text-lg font-semibold text-slate-950">{t("title")}</h2>
      <p className="mb-0 mt-1 text-sm leading-relaxed text-slate-600">{t("description")}</p>
      {loadError ? (
        <div className="mt-3">
          <p role="alert" className="m-0 text-sm text-red-800">{t(loadError)}</p>
          {loadError === "loadFailed" ? (
            <button type="button" onClick={reload} className="mt-2 min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium">
              {t("retry")}
            </button>
          ) : null}
        </div>
      ) : null}
      {!saved && !loadError ? <p role="status" className="mb-0 mt-3 text-sm text-slate-600">{t("loading")}</p> : null}
      {saved && draft ? (
        <form onSubmit={save} className="mt-3">
          <fieldset disabled={busy || !saved.canEdit} aria-labelledby="school-ai-settings-title"
            className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-solid border-slate-200 bg-slate-50 p-3">
              <label htmlFor="school-pupil-ai-help" className="text-sm font-semibold text-slate-950">{t("pupilHelp")}</label>
              <select id="school-pupil-ai-help" value={draft.pupilHelpDisabled ? "off" : "on"} className={selectClass}
                onChange={event => {
                  setDraft({ ...draft, pupilHelpDisabled: event.target.value === "off" });
                  setNotice(null);
                }}>
                <option value="on">{t("on")}</option>
                <option value="off">{t("off")}</option>
              </select>
            </div>
            <div className="min-w-0 rounded-lg border border-solid border-slate-200 bg-slate-50 p-3">
              <label htmlFor="school-teacher-ai-feedback" className="text-sm font-semibold text-slate-950">{t("teacherFeedback")}</label>
              <select id="school-teacher-ai-feedback"
                value={draft.teacherFeedbackDisabled === null ? "mixed" : draft.teacherFeedbackDisabled ? "off" : "on"}
                aria-describedby={saved.policy.teacherFeedbackDisabled === null ? "school-teacher-ai-feedback-mixed" : undefined}
                className={selectClass}
                onChange={event => {
                  const value = event.target.value;
                  setDraft({ ...draft, teacherFeedbackDisabled: value === "mixed" ? null : value === "off" });
                  setNotice(null);
                }}>
                {saved.policy.teacherFeedbackDisabled === null ? <option value="mixed">{t("mixed")}</option> : null}
                <option value="on">{t("on")}</option>
                <option value="off">{t("off")}</option>
              </select>
              {saved.policy.teacherFeedbackDisabled === null ? (
                <p id="school-teacher-ai-feedback-mixed" className="mb-0 mt-2 text-sm text-slate-600">{t("mixedHelp")}</p>
              ) : null}
            </div>
          </fieldset>
          {saved.canEdit ? (
            <button type="submit" disabled={busy || !changed}
              className="mt-3 min-h-11 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-55">
              {t(busy ? "saving" : "save")}
            </button>
          ) : <p className="mb-0 mt-3 text-sm text-slate-600">{t("readonly")}</p>}
        </form>
      ) : null}
      {notice ? (
        <p role={notice === "saved" ? "status" : "alert"}
          className={notice === "saved" ? "mb-0 mt-2 text-sm text-emerald-800" : "mb-0 mt-2 text-sm text-red-800"}>
          {t(notice)}
        </p>
      ) : null}
    </>
  );
}
