"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import type { User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { printPupilCodeCard } from "@/lib/printPupilCodeCard";

const endpoint = "/api/teacher/private-pupil-code";
const buttonBase = "min-h-10 rounded-lg border bg-white px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-60";
const button = `${buttonBase} border-slate-300 text-slate-800 hover:bg-slate-50`;
const dangerButton = `${buttonBase} border-red-300 text-red-800 hover:bg-red-50`;

export async function requestPrivateTeacherPupilCode<T>(user: User, query: URLSearchParams | null, init?: RequestInit): Promise<T> {
  if (auth.currentUser !== user) throw new Error("forbidden");
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw new Error("forbidden");
  const response = await fetch(query ? `${endpoint}?${query}` : endpoint, {
    ...init,
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const value = await response.json() as T & { error?: string };
  if (auth.currentUser !== user) throw new Error("forbidden");
  if (!response.ok) throw new Error(value.error ?? "failed");
  return value;
}

type CodeCard = { code?: string; teacherId: string; commonCodeReady?: boolean };
type ApprovedBrowser = { id: string; approvedAt: number };
type AccessChange = { action: "rotate" } | { action: "revoke-device"; deviceId: string };
type Operation = "code" | "browsers" | "access" | "clipboard";
type ErrorMessage = "failed" | "browsersFailed" | "accessChangeFailed" | "printFailed";
type Feedback = "codeCopied" | "linkCopied" | "codeRotated" | "browserRevoked";

export default function PrivateTeacherPupilCode({ spaceId, memberId, user, displayName, mode = "member" }: {
  spaceId: string; memberId: string; user: User; displayName: string; mode?: "member" | "new-pupil" | "browsers";
}) {
  const browsersOnly = mode === "browsers";
  const showBrowserManagement = mode !== "new-pupil";
  const locale = useLocale();
  const format = useFormatter();
  const t = useTranslations("teacherMembers.privatePupilCode");
  const codeCopy = useTranslations("teacherMembers.studentCode");
  const printCopy = useTranslations("teacherMembers.schoolPupil.print");
  const printFrame = useRef<HTMLIFrameElement | null>(null);
  useEffect(() => () => printFrame.current?.remove(), []);
  const browsersId = useId();
  const rotateId = useId();
  const [card, setCard] = useState<CodeCard | null>(null);
  const [hasIssuedCode, setHasIssuedCode] = useState(false);
  const [browsers, setBrowsers] = useState<ApprovedBrowser[] | null>(null);
  const [confirmation, setConfirmation] = useState<AccessChange | null>(null);
  const [busy, setBusy] = useState<Operation | null>(null);
  const [error, setError] = useState<ErrorMessage | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const visibleCard = auth.currentUser === user ? card : null;
  const visibleBrowsers = auth.currentUser === user ? browsers : null;
  const browsersOpen = visibleBrowsers !== null || busy === "browsers";
  const readyToIssue = Boolean(visibleCard && !visibleCard.code) || (mode === "new-pupil" && !hasIssuedCode);

  async function run(operation: Operation, errorMessage: ErrorMessage, task: () => Promise<void>) {
    if (busy || auth.currentUser !== user) return;
    setBusy(operation);
    setError(null);
    setFeedback(null);
    try {
      await task();
    } catch {
      setError(errorMessage);
    } finally {
      setBusy(null);
    }
  }

  function readOrIssue(issue: boolean) {
    return run("code", "failed", async () => {
      const next = await requestPrivateTeacherPupilCode<CodeCard>(
        user, issue ? null : new URLSearchParams({ spaceId, memberId }),
        issue ? { method: "POST", body: JSON.stringify({ action: "issue", spaceId, memberId }) } : undefined,
      );
      setCard(next);
      setHasIssuedCode(Boolean(next.code));
    });
  }

  function copy(link: boolean) {
    if (!visibleCard?.code) return;
    const { code, teacherId } = visibleCard;
    return run("clipboard", "failed", async () => {
      const value = link
        ? new URL(`/${locale}/join?${new URLSearchParams({ teacher: teacherId })}`, window.location.origin).href
        : code;
      await navigator.clipboard.writeText(value);
      setFeedback(link ? "linkCopied" : "codeCopied");
    });
  }

  function printCode() {
    if (!visibleCard?.code || busy || auth.currentUser !== user) return;
    setError(null);
    printFrame.current?.remove();
    try {
      const entry = new URL("/" + locale + "/join?" + new URLSearchParams({ teacher: visibleCard.teacherId }), window.location.origin);
      printFrame.current = printPupilCodeCard(locale, printCopy("title"), displayName, [
        { label: t("title"), value: visibleCard.code, code: true },
        { label: printCopy("address"), value: visibleCard.commonCodeReady ? codeCopy("printCommonInstructions") : entry.href },
        { label: codeCopy("firstTime"), value: t("printApproval") },
      ]);
    } catch {
      setError("printFailed");
    }
  }

  function toggleCode() {
    if (visibleCard?.code) {
      printFrame.current?.remove();
      setCard(null);
      setFeedback(null);
      setError(null);
      return;
    }
    void readOrIssue(readyToIssue);
  }

  function toggleBrowsers() {
    if (browsersOpen) {
      setBrowsers(null);
      setConfirmation(null);
      return;
    }
    void run("browsers", "browsersFailed", async () => {
      const { devices } = await requestPrivateTeacherPupilCode<{ devices: ApprovedBrowser[] }>(
        user, new URLSearchParams({ spaceId, memberId, section: "devices" }),
      );
      setBrowsers(devices);
    });
  }

  function askToConfirm(change: AccessChange) {
    setConfirmation(change);
    setError(null);
    setFeedback(null);
  }

  function changeAccess(change: AccessChange) {
    void run("access", "accessChangeFailed", async () => {
      setConfirmation(null);
      const request = {
        method: "POST",
        body: JSON.stringify({ ...change, spaceId, memberId }),
      };
      if (change.action === "rotate") {
        setCard(null);
        const next = await requestPrivateTeacherPupilCode<CodeCard>(user, null, request);
        if (!next.code) throw new Error("failed");
        setCard(next);
        setHasIssuedCode(true);
        setBrowsers(current => current ? [] : null);
        setFeedback("codeRotated");
      } else {
        await requestPrivateTeacherPupilCode<{ ok: true }>(user, null, request);
        setBrowsers(current => current?.filter(browser => browser.id !== change.deviceId) ?? null);
        setFeedback("browserRevoked");
      }
    });
  }

  function confirmChange(change: AccessChange, id: string) {
    const rotating = change.action === "rotate";
    return (
      <div id={id} className="mt-2 rounded-lg border border-red-200 bg-white p-3">
        <p className="m-0 text-sm text-slate-800">{t(rotating ? "rotateDescription" : "revokeDescription")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" disabled={busy !== null} className={dangerButton} onClick={() => changeAccess(change)}>
            {t(rotating ? "confirmRotate" : "confirmRevoke")}
          </button>
          <button type="button" className={button} onClick={() => setConfirmation(null)}>{t("cancelChange")}</button>
        </div>
      </div>
    );
  }

  return <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
    <h4 className="m-0 text-sm font-semibold">{t("title")}</h4>
    {!browsersOnly ? <p className="my-1 text-sm text-slate-700">{t(visibleCard?.commonCodeReady ? "commonDescription" : "description")}</p> : null}
    {visibleCard?.code ? <p className="my-2 font-mono text-base font-semibold tracking-wide">{visibleCard.code}</p> : null}
    {visibleCard?.code && !visibleCard.commonCodeReady ? <p className="my-1 text-sm text-slate-700">{codeCopy("printScopedInstructions")}</p> : null}
    <div className="mt-2 flex flex-wrap gap-2">
      {!browsersOnly ? <button type="button" disabled={busy !== null} className={button} onClick={toggleCode}>
        {t(busy === "code" ? "working" : visibleCard?.code ? "hide" : readyToIssue ? "issue" : "show")}
      </button> : null}
      {visibleCard?.code ? <>
        <button type="button" disabled={busy !== null} className={button} onClick={() => void copy(true)}>{t("copyLink")}</button>
        <button type="button" disabled={busy !== null} className={button} onClick={() => void copy(false)}>{t("copyCode")}</button>
        <button type="button" disabled={busy !== null} className={button} onClick={printCode}>{printCopy("action")}</button>
      </> : null}
      {mode === "member" && (hasIssuedCode || Boolean(visibleBrowsers?.length)) ? (
        <button type="button" disabled={busy !== null} className={button} aria-expanded={confirmation?.action === "rotate"}
          aria-controls={confirmation?.action === "rotate" ? rotateId : undefined}
          onClick={() => askToConfirm({ action: "rotate" })}>
          {t("rotate")}
        </button>
      ) : null}
      {showBrowserManagement ? (
        <button type="button" disabled={busy !== null} className={button} aria-expanded={browsersOpen} aria-controls={browsersId} onClick={toggleBrowsers}>
          {t("approvedBrowsers")}
        </button>
      ) : null}
    </div>
    {confirmation?.action === "rotate" ? confirmChange(confirmation, rotateId) : null}
    {showBrowserManagement ? <div id={browsersId} hidden={!browsersOpen}>
      {busy === "browsers" ? <p role="status" className="mb-0 mt-2 text-sm text-slate-700">{t("loadingBrowsers")}</p> : null}
      {visibleBrowsers && visibleBrowsers.length === 0 ? <p className="mb-0 mt-2 text-sm text-slate-700">{t("noApprovedBrowsers")}</p> : null}
      {visibleBrowsers?.length ? (
        <ul className="m-0 mt-2 list-none space-y-2 p-0">
          {visibleBrowsers.map((browser, index) => {
            const titleId = `${browsersId}-browser-${index}`;
            const confirmationId = `${titleId}-revoke`;
            const approvedAt = browser.approvedAt > 0 && Number.isFinite(browser.approvedAt)
              ? format.dateTime(browser.approvedAt, { dateStyle: "medium", timeStyle: "short" })
              : null;
            const confirming = confirmation?.action === "revoke-device" && confirmation.deviceId === browser.id;
            return (
              <li key={browser.id} className="rounded-lg border border-emerald-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div id={titleId}>
                    <p className="m-0 text-sm font-semibold text-slate-800">{t("browser", { number: index + 1 })}</p>
                    <p className="m-0 text-sm text-slate-600">
                      {approvedAt ? t("browserApprovedAt", { date: approvedAt }) : t("browserApprovalDateUnknown")}
                    </p>
                  </div>
                  <button type="button" disabled={busy !== null} className={button} aria-describedby={titleId}
                    aria-expanded={confirming} aria-controls={confirming ? confirmationId : undefined}
                    onClick={() => askToConfirm({ action: "revoke-device", deviceId: browser.id })}>
                    {t("revokeBrowser")}
                  </button>
                </div>
                {confirming ? confirmChange(confirmation, confirmationId) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div> : null}
    {feedback ? <p role="status" className="mb-0 mt-2 text-sm text-emerald-950">{t(feedback)}</p> : null}
    {error ? <p role="alert" className="mb-0 mt-2 text-sm text-red-800">{t(error)}</p> : null}
  </section>;
}
