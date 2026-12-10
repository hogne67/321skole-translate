"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { ensureAnonymousUser } from "@/lib/anonAuth";
import { clearLastStudentSpaceId } from "@/lib/studentLastSpace";
import { hasSchoolPupilCodeSession } from "@/lib/studentRoomRefresh";
import { forgetRememberedPupilBrowser, rememberedPupilBrowserEnabled } from "@/lib/pupilBrowser.client";

type JoinResult = { ok: true; preview: false }
  | { ok: true; preview: true; approvalRequired: true; approvalCode: string }
  | { ok: true; preview: true; switchRequired: true }
  | { error: string };
type Confirmation = { uid: string; kind: "approval"; code: string } | { uid: string; kind: "switch" };
type CodeRequest = { statusOnly?: boolean; automatic?: boolean; switchFrom?: string };

const errorKeys: Record<string, string> = {
  invalid_student_code: "privateTeacher.invalidCode",
  student_code_attempts: "errors.studentCodeAttempts",
  request_expired: "errors.requestExpired",
  request_unavailable: "errors.requestUnavailable",
  request_rejected: "errors.accountRequestRejected",
  account_request_rejected: "errors.accountRequestRejected",
  access_revoked: "errors.accessRevoked",
  identity_conflict: "errors.identityConflict",
};
const commonStatusErrors = new Set(["student_code_attempts", "request_expired", "request_rejected", "account_request_rejected"]);

export default function PupilCodeJoinForm({ teacherId, openContent = false, signedOut = false, returnRoomCode, fromSpaces = false }: {
  teacherId?: string; openContent?: boolean; signedOut?: boolean; returnRoomCode?: string; fromSpaces?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("join");
  const commonCode = teacherId === undefined;
  const failedKey = commonCode ? "commonCode.failed" : "privateTeacher.failed";
  const [user, setUser] = useState<User | null>();
  const [studentCode, setStudentCode] = useState("");
  const [rememberBrowser, setRememberBrowser] = useState(false);
  const rememberHelpId = useId();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const currentConfirmation = confirmation?.uid === user?.uid ? confirmation : null;
  const approvalCode = currentConfirmation?.kind === "approval" ? currentConfirmation.code : null;
  const accountSignedIn = user && !user.isAnonymous;
  const legacyParams = new URLSearchParams({ method: "code", legacy: "1" });
  if (returnRoomCode) legacyParams.set("code", returnRoomCode);
  if (openContent) legacyParams.set("next", "content");
  if (signedOut) legacyParams.set("signedOut", "1");
  const roomAccountParams = new URLSearchParams(legacyParams);
  roomAccountParams.set("method", "account");
  roomAccountParams.delete("legacy");
  const secondaryLinkClass = "inline-flex min-h-10 items-center text-sm font-semibold text-emerald-800 underline underline-offset-4";

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const request = useCallback(async ({ statusOnly = false, automatic = false, switchFrom }: CodeRequest = {}) => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    if (!automatic) {
      setBusy(true);
      setError(null);
    }
    try {
      await auth.authStateReady();
      if (controller.signal.aborted) return;
      if (switchFrom) {
        if (auth.currentUser?.uid !== switchFrom) return;
        if (rememberedPupilBrowserEnabled) await forgetRememberedPupilBrowser(controller.signal);
        if (controller.signal.aborted || auth.currentUser?.uid !== switchFrom) return;
        await signOut(auth);
        if (controller.signal.aborted) return;
        clearLastStudentSpaceId();
        setConfirmation(null);
      }
      const currentUser = auth.currentUser ?? (!statusOnly ? await ensureAnonymousUser() : null);
      if (!currentUser?.isAnonymous || controller.signal.aborted) return;
      const method = commonCode ? { method: "common-code" } : { method: "private-code", teacherId };
      const response = await fetch("/api/spaces/join", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await currentUser.getIdToken()}` },
        body: JSON.stringify({
          ...method, studentCode: studentCode.trim(), ...(statusOnly ? { statusOnly: true } : { submit: true }),
          ...(rememberedPupilBrowserEnabled && rememberBrowser ? { rememberBrowser: true } : {}),
        }),
        signal: controller.signal,
      });
      const result: JoinResult = await response.json();
      if (controller.signal.aborted || auth.currentUser?.uid !== currentUser.uid) return;
      if (!response.ok || "error" in result || result.ok !== true) {
        if (automatic && response.status >= 500) return;
        setConfirmation(null);
        const errorKey = "error" in result && (!commonCode || commonStatusErrors.has(result.error)) ? errorKeys[result.error] : undefined;
        setError(t(errorKey ?? (commonCode && response.status < 500 ? "commonCode.invalidCode" : failedKey)));
      } else if (result.preview === false) {
        clearLastStudentSpaceId();
        const resumeRoom = !openContent && returnRoomCode
          && await hasSchoolPupilCodeSession(currentUser, controller.signal).catch(() => false);
        if (controller.signal.aborted || auth.currentUser?.uid !== currentUser.uid) return;
        if (resumeRoom) {
          window.location.replace(`/${locale}/join?${new URLSearchParams({ code: returnRoomCode })}`);
        } else {
          window.location.replace(openContent ? `/${locale}/content` : `/${locale}/student/spaces`);
        }
      } else if (commonCode && "switchRequired" in result && result.switchRequired === true) {
        setConfirmation({ uid: currentUser.uid, kind: "switch" });
        setError(null);
      } else if ("approvalRequired" in result && result.approvalRequired === true && /^[0-9]{6}$/.test(result.approvalCode)) {
        setConfirmation({ uid: currentUser.uid, kind: "approval", code: result.approvalCode });
        setError(null);
      } else {
        setConfirmation(null);
        setError(t(failedKey));
      }
    } catch {
      if (!controller.signal.aborted && !automatic) setError(t(switchFrom ? "errors.switchSignInFailed" : failedKey));
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!automatic) setBusy(false);
      }
    }
  }, [commonCode, failedKey, locale, openContent, rememberBrowser, returnRoomCode, studentCode, t, teacherId]);

  useEffect(() => {
    if (!approvalCode) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void request({ statusOnly: true, automatic: true });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [approvalCode, request]);

  useEffect(() => () => { activeRequest.current?.abort(); activeRequest.current = null; }, []);

  async function switchToPupilCode() {
    setBusy(true);
    setError(null);
    try {
      await signOut(auth);
      clearLastStudentSpaceId();
      setStudentCode("");
      setRememberBrowser(false);
      setConfirmation(null);
    } catch {
      setError(t("errors.switchSignInFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md p-4">
      <h1 className="text-2xl font-semibold">{t("privateTeacher.title")}</h1>
      <p className="mt-2 text-sm text-slate-600">{t(fromSpaces ? "commonCode.fromSpacesHelp" : commonCode ? "commonCode.help" : "privateTeacher.help")}</p>
      {signedOut ? <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-slate-800">{t("session.signedOut")}</p> : null}
      <form
        onSubmit={event => {
          event.preventDefault();
          if (!busy && user !== undefined && !accountSignedIn && currentConfirmation?.kind !== "switch") {
            void request({ statusOnly: Boolean(approvalCode) });
          }
        }}
        className="mt-4 grid gap-4 rounded-2xl border bg-white p-4 shadow-sm"
      >
        {accountSignedIn ? (
          <>
            <p className="m-0 text-sm">{t("privateTeacher.accountSignedIn")}</p>
            <button type="button" disabled={busy} onClick={() => void switchToPupilCode()} className="rounded-xl border px-3 py-3 font-semibold">
              {t("privateTeacher.switchToCode")}
            </button>
          </>
        ) : currentConfirmation?.kind === "switch" ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p role="status" className="m-0">{t(rememberedPupilBrowserEnabled ? "commonCode.switchAndForgetHelp" : "commonCode.switchHelp")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void request({ switchFrom: currentConfirmation.uid })}
                className="min-h-11 rounded-lg bg-slate-950 px-3 font-semibold text-white disabled:opacity-50">
                {t("commonCode.switchAndContinue")}
              </button>
              <button type="button" disabled={busy} onClick={() => {
                setConfirmation(null);
                setStudentCode("");
                setRememberBrowser(false);
                setError(null);
              }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 font-semibold">
                {t("confirmation.cancel")}
              </button>
            </div>
          </div>
        ) : approvalCode ? (
          <>
            <div role="status" className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
              <p className="m-0 font-semibold">{t("account.pending")}</p>
              <p className="m-0">{t("approval.waiting")}</p>
              <p className="m-0 font-mono text-3xl font-bold tracking-widest" aria-label={t("approval.codeLabel")}>{approvalCode}</p>
            </div>
            <button type="submit" disabled={busy} className="min-h-11 text-sm font-semibold text-emerald-800 underline disabled:opacity-50">
              {t("approval.check")}
            </button>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="private-student-code" className="text-sm font-medium">{t("fields.studentCode.label")}</label>
              <input id="private-student-code" value={studentCode} onChange={event => setStudentCode(event.target.value.toUpperCase())}
                required disabled={busy || user === undefined} maxLength={32} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-50" />
            </div>
            {rememberedPupilBrowserEnabled ? (
              <div className="text-sm text-slate-700">
                <label className="inline-flex min-h-11 items-center gap-2 font-medium">
                  <input type="checkbox" checked={rememberBrowser} onChange={event => setRememberBrowser(event.target.checked)}
                    disabled={busy || user === undefined} aria-describedby={rememberHelpId} className="h-4 w-4 accent-emerald-700" />
                  {t("privateTeacher.rememberBrowser")}
                </label>
                <p id={rememberHelpId} className="m-0 text-xs">{t("privateTeacher.rememberBrowserHelp")}</p>
              </div>
            ) : null}
            <button type="submit" disabled={busy || user === undefined} className="rounded-xl bg-slate-950 px-3 py-3 font-semibold text-white disabled:opacity-50">
              {t(busy ? "actions.checking" : "privateTeacher.continue")}
            </button>
          </>
        )}
        {error ? <p role="alert" className="m-0 text-sm text-red-700">{error}</p> : null}
      </form>
      {commonCode && (!currentConfirmation || returnRoomCode || fromSpaces) ? (
        <div className="mt-3 flex flex-wrap gap-x-4">
          {!currentConfirmation ? (
            <Link href={"/" + locale + "/join?" + legacyParams} className={secondaryLinkClass}>
              {t("commonCode.useRoomCode")}
            </Link>
          ) : null}
          {returnRoomCode ? (
            <Link href={"/" + locale + "/join?" + roomAccountParams} className={secondaryLinkClass}>
              {t("account.title")}
            </Link>
          ) : fromSpaces ? (
            <Link href={"/" + locale + "/student/spaces"} className={secondaryLinkClass}>
              {t("commonCode.backToSpaces")}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
