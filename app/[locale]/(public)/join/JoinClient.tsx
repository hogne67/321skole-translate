"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ensureAnonymousUser } from "@/lib/anonAuth";
import { clearLastStudentSpaceId, saveLastStudentSpaceId } from "@/lib/studentLastSpace";
import { hasSchoolPupilCodeSession } from "@/lib/studentRoomRefresh";
import { parsePupilAccountProviders } from "@/lib/security/schoolPupilProviders";
import { privatePupilCodeVisible } from "@/lib/privatePupilCodeConfig";
import { forgetRememberedPupilBrowser, rememberedPupilBrowserEnabled } from "@/lib/pupilBrowser.client";
import { useLocale, useTranslations } from "next-intl";
import PupilCodeJoinForm from "./PrivatePupilJoinForm";

type JoinAction = { confirm?: boolean; switchPupil?: boolean; renew?: boolean; cancel?: boolean; submit?: boolean; statusOnly?: boolean; newRound?: boolean };

type Preview = { spaceId: string; title: string; displayName?: string; switchRequired?: boolean; currentDisplayName?: string | null; signedInAccount?: boolean; preview: boolean; approvalRequired?: boolean; approvalCode?: string; expired?: boolean; renewRequired?: boolean; requestState?: "rejected" | "cancelled" | "replace" };

function roomEntryHref(locale: string, code: string, accountJoin: boolean, openContent: boolean, page: "login" | "onboarding" = "login") {
  const params = new URLSearchParams({ code: code.trim(), method: accountJoin ? "account" : "code" });
  if (openContent) params.set("next", "content");
  const next = `/${locale}/join?${params}`;
  return `/${locale}/${page}?next=${encodeURIComponent(next)}`;
}

export default function JoinClient() {
  const params = useSearchParams();
  const teacherId = params.get("teacher") ?? "";
  if (privatePupilCodeVisible && /^[A-Za-z0-9_-]{1,128}$/.test(teacherId)) {
    return <PupilCodeJoinForm key={teacherId} teacherId={teacherId} />;
  }
  const school = params.get("school") ?? "";
  const schoolId = /^[A-Za-z0-9_-]{1,128}$/.test(school) ? school : "";
  const initialCode = schoolId ? "" : params.get("code") ?? "";
  const initialStudentCode = schoolId ? "" : params.get("studentCode") ?? "";
  const method = params.get("method");
  const signedOut = params.get("signedOut") === "1";
  const openContent = params.get("next") === "content";
  const returnRoomCode = params.get("returnRoomCode")?.trim().toUpperCase() ?? "";
  const fromSpaces = params.get("from") === "spaces";
  const preferAccount = method === "account";
  if (process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true" && (method === "code" || (!method && openContent))
    && params.get("legacy") !== "1" && !school && !teacherId && !initialCode && !params.get("roomCode")
    && !initialStudentCode && (!signedOut || rememberedPupilBrowserEnabled)) {
    return <PupilCodeJoinForm key={JSON.stringify([openContent, returnRoomCode, fromSpaces])}
      openContent={openContent} signedOut={signedOut}
      returnRoomCode={/^[A-Z0-9]{4,12}$/.test(returnRoomCode) ? returnRoomCode : undefined} fromSpaces={fromSpaces} />;
  }
  // Keep the printed pupil links, dedicated code entry and shared-PC sign-out flow.
  const codeEntry = method === "code" || (method !== "account" && (openContent || signedOut));
  const accountJoin = !schoolId && !initialStudentCode && !codeEntry;
  return (
    <JoinForm
      key={JSON.stringify([schoolId, initialCode, initialStudentCode, signedOut, openContent, accountJoin, preferAccount])}
      schoolId={schoolId}
      initialCode={initialCode}
      initialStudentCode={initialStudentCode}
      signedOut={signedOut}
      openContent={openContent}
      accountJoin={accountJoin}
      preferAccount={preferAccount}
    />
  );
}

function JoinForm({ schoolId, initialCode, initialStudentCode, signedOut, openContent, accountJoin, preferAccount }: {
  schoolId: string;
  initialCode: string;
  initialStudentCode: string;
  signedOut: boolean;
  openContent: boolean;
  accountJoin: boolean;
  preferAccount: boolean;
}) {
  const t = useTranslations("join");
  const closureText = useTranslations("spaces.roomClosure");
  const tLanding = useTranslations("landing.hero");
  const locale = useLocale();
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [studentCode, setStudentCode] = useState(initialStudentCode);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [accountRequestPending, setAccountRequestPending] = useState(false);
  const [requestRenewal, setRequestRenewal] = useState<"expired" | "confirmation_required" | null>(null);
  const [busy, setBusy] = useState(Boolean(initialCode.trim() && initialStudentCode.trim()));
  const [error, setError] = useState<string | null>(null);
  const [recovery, setRecovery] = useState<"code" | "provider" | "profile" | "schoolAccount" | null>(null);
  const [accountUser, setAccountUser] = useState<User | null>();
  const waitingForSchoolAuth = Boolean(schoolId) && accountUser === undefined;
  const [schoolSession, setSchoolSession] = useState<{ user: User; active: boolean } | null>(null);
  const automaticCheckStarted = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!accountJoin && !schoolId) return;
    return onAuthStateChanged(auth, user => {
      setAccountUser(user);
      setAccountRequestPending(false);
      setRequestRenewal(null);
    });
  }, [accountJoin, schoolId]);

  useEffect(() => {
    if (!accountJoin || preferAccount || !accountUser?.isAnonymous) return;
    const controller = new AbortController();
    async function checkSession(user: User) {
      let active = false;
      try {
        active = await hasSchoolPupilCodeSession(user, controller.signal);
      } catch {
        // Keep the standard join options when a session check is unavailable.
      }
      if (!controller.signal.aborted) setSchoolSession({ user, active });
    }
    void checkSession(accountUser);
    return () => controller.abort();
  }, [accountJoin, accountUser, preferAccount]);

  const schoolRoomJoin = !preferAccount && Boolean(accountUser?.isAnonymous && schoolSession?.user === accountUser && schoolSession.active);
  const checkingSchoolSession = !preferAccount && Boolean(accountUser?.isAnonymous && schoolSession?.user !== accountUser);

  const request = useCallback(async ({ confirm, switchPupil, renew, cancel, submit, statusOnly, newRound }: JoinAction = {}) => {
    if (activeRequest.current) return;
    const controller = new AbortController(); activeRequest.current = controller;
    setBusy(true); setError(null); setRecovery(null); setRequestRenewal(null);
    try {
      if (confirm && switchPupil) {
        if (rememberedPupilBrowserEnabled) {
          const previousUid = auth.currentUser?.uid;
          try { await forgetRememberedPupilBrowser(controller.signal); }
          catch { throw new Error(t("errors.switchSignInFailed")); }
          if (controller.signal.aborted || auth.currentUser?.uid !== previousUid) return;
        }
        await signOut(auth);
        clearLastStudentSpaceId();
      }
      await auth.authStateReady();
      if (schoolId && auth.currentUser && !auth.currentUser.isAnonymous) {
        setRecovery("schoolAccount");
        throw new Error(t("errors.schoolCodeGuestRequired"));
      }
      if (accountJoin && (!auth.currentUser || (auth.currentUser.isAnonymous && !schoolRoomJoin))) {
        if (!statusOnly) router.push(roomEntryHref(locale, code, accountJoin, openContent));
        return;
      }
      const user = auth.currentUser ?? await ensureAnonymousUser();
      let payload;
      if (schoolId) payload = { method: "school-code", schoolId, studentCode: studentCode.trim() };
      else if (schoolRoomJoin) payload = { method: "school-room", code: code.trim(), submit, statusOnly, newRound };
      else if (accountJoin) payload = { method: "account", code: code.trim(), submit, requestAccess: !statusOnly, statusOnly, newRound };
      else payload = { code: code.trim(), studentCode: studentCode.trim(), confirm, renew, cancel, submit };
      const response = await fetch("/api/spaces/join", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken(accountJoin && !schoolRoomJoin && !statusOnly)}` },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted || auth.currentUser?.uid !== user.uid) return;
      if (!response.ok) {
        setPreview(null); // Stop polling a rejected/removed/invalid request.
        setAccountRequestPending(false);
        if (accountJoin && (data.error === "request_expired" || data.error === "request_confirmation_required")) {
          setRequestRenewal(data.error === "request_expired" ? "expired" : "confirmation_required");
        }
        if (data.error === "room_closed") throw new Error(closureText("joinPaused"));
        if (schoolRoomJoin && data.error === "room_unavailable") {
          throw new Error(t("errors.roomUnavailableWithSchoolCode", { action: t("actions.switchSignIn") }));
        }
        if (!accountJoin && ["school_pupil_code_disabled", "school_pupil_account_required"].includes(data.error)) setRecovery("code");
        if (accountJoin && data.error === "account_profile_incomplete") setRecovery("profile");
        if (data.error === "school_pupil_provider_disabled") {
          setRecovery("provider");
          const providers = parsePupilAccountProviders(data.pupilAccountProviders);
          if (providers) {
            const methods = new Intl.ListFormat(locale).format(providers.map(provider => t(`account.providers.${provider}`)));
            throw new Error(t("errors.schoolProviderMethods", { methods }));
          }
        }
        const key: Record<string, string> = {
          space_not_found: "spaceNotFound", student_code_required: "studentCodeRequired", invalid_student_code: "invalidStudentCode",
          identity_conflict: "identityConflict", missing_pupil_name: "missingPupilName", access_revoked: "accessRevoked", room_unavailable: "roomUnavailable",
          manager_account: "managerAccount", student_code_attempts: "studentCodeAttempts",
          request_not_pending: "requestChanged", request_closed: "requestChanged",
          request_changed: "requestChanged", request_expired: "requestExpired",
          request_confirmation_required: "requestConfirmationRequired", request_unavailable: "requestUnavailable",
          request_temporarily_paused: "requestTemporarilyPaused",
          account_required: "accountRequired", account_email_unverified: "accountEmailUnverified",
          account_role_ineligible: "accountRoleIneligible", account_profile_incomplete: "accountProfileIncomplete",
          account_invitation_required: "accountInvitationRequired",
          account_request_rejected: "accountRequestRejected",
          account_request_unavailable: "requestChanged",
          account_capacity_reached: "teacherLimitReached",
          school_pupil_code_disabled: "schoolPupilCodeDisabled",
          school_pupil_provider_disabled: "schoolProviderDisabled",
          school_pupil_account_required: "schoolPupilAccountRequired",
          school_code_guest_required: "schoolCodeGuestRequired",
          school_code_session_required: "schoolCodeSessionRequired",
          account_transfer_conflict: "accountTransferConflict",
          account_transfer_unavailable: "accountTransferUnavailable",
        };
        throw new Error(t(`errors.${key[data.error] ?? "joinFailed"}`));
      }
      if (data.accountRequestPending) setAccountRequestPending(true);
      else if (data.cancelled) setPreview(null);
      else if (!data.preview) {
        setAccountRequestPending(false);
        if (schoolId) {
          clearLastStudentSpaceId();
          // Start the authenticated view with the persisted anonymous session.
          window.location.replace(`/${locale}/student/spaces`);
        } else {
          saveLastStudentSpaceId(data.spaceId);
          router.replace(openContent || (accountJoin && !schoolRoomJoin && !statusOnly) ? `/${locale}/content` : `/${locale}/student/spaces/${data.spaceId}`);
        }
      } else setPreview(data);
    } catch (e) {
      if (!controller.signal.aborted) {
        setPreview(null);
        setAccountRequestPending(false);
        setError(e instanceof Error ? e.message : t("errors.joinFailed"));
      }
    }
    finally { if (activeRequest.current === controller) { activeRequest.current = null; setBusy(false); } }
  }, [code, studentCode, locale, openContent, accountJoin, schoolId, schoolRoomJoin, router, t, closureText]);

  useEffect(() => () => { activeRequest.current?.abort(); activeRequest.current = null; }, []);

  async function switchSignIn() {
    if (busy) return;
    setBusy(true);
    try {
      if (schoolRoomJoin && rememberedPupilBrowserEnabled) {
        const previousUid = auth.currentUser?.uid;
        await forgetRememberedPupilBrowser();
        if (auth.currentUser?.uid !== previousUid) throw new Error(t("errors.switchSignInFailed"));
      }
      await signOut(auth);
      clearLastStudentSpaceId();
      if (schoolId) window.location.reload();
      else window.location.replace(roomEntryHref(locale, code, accountJoin, openContent));
    } catch {
      setError(t("errors.switchSignInFailed"));
      setBusy(false);
    }
  }

  async function cancelPreview() {
    activeRequest.current?.abort(); activeRequest.current = null; setBusy(false);
    if (preview?.approvalRequired && preview.approvalCode) await request({ cancel: true });
    else setPreview(null);
  }

  useEffect(() => {
    if (automaticCheckStarted.current || !initialCode.trim() || !initialStudentCode.trim()) return;
    automaticCheckStarted.current = true;
    void request();
  }, [initialCode, initialStudentCode, request]);

  const waiting = Boolean(preview?.approvalRequired && preview.approvalCode && !preview.expired);
  useEffect(() => {
    if (!waiting && !accountRequestPending) return;
    // Read-only checks do not renew or create requests. Stop polling on unmount.
    const timer = window.setInterval(() => {
      if (!document.hidden) void request(accountRequestPending ? { statusOnly: true } : undefined);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [waiting, accountRequestPending, request]);

  function codeInput(id: string, field: string, value: string, setValue: (value: string) => void) {
    return <div>
      <label htmlFor={id} className="text-sm font-medium">{t(`fields.${field}.label`)}</label>
      <input id={id} value={value} onChange={e => { setValue(e.target.value.toUpperCase()); setPreview(null); setRequestRenewal(null); }}
        required disabled={busy || waitingForSchoolAuth || Boolean(preview) || accountRequestPending} maxLength={id === "student-code" ? 13 : 12} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-50" />
    </div>;
  }
  const useAccount = Boolean(accountUser && !accountUser.isAnonymous);
  const checkingSignIn = accountJoin && (accountUser === undefined || checkingSchoolSession);
  const alternateParams = new URLSearchParams({ method: accountJoin ? "code" : "account" });
  if (code.trim()) {
    const commonCode = accountJoin && (!signedOut || rememberedPupilBrowserEnabled)
      && process.env.NEXT_PUBLIC_COMMON_PUPIL_CODE_ENABLED === "true";
    alternateParams.set(commonCode ? "returnRoomCode" : "code", code.trim());
  }
  if (openContent) alternateParams.set("next", "content");
  if (signedOut) alternateParams.set("signedOut", "1");
  const alternateEntry = !schoolId && !checkingSignIn && !busy && !preview && !accountRequestPending && (recovery === "code" || !initialStudentCode) ? (
    <Link href={`/${locale}/join?${alternateParams}`}
      className="inline-flex min-h-10 items-center text-sm font-semibold text-emerald-800 underline">
      {t(accountJoin ? "account.useCode" : "account.title")}
    </Link>
  ) : null;
  const hasActiveSignIn = accountJoin && (useAccount || schoolRoomJoin);
  return <div className="mx-auto max-w-md p-4">
    <h1 className="text-2xl font-semibold">{schoolId ? t("school.title") : !accountJoin && openContent ? tLanding("ctaStudentCode") : t("title")}</h1>
    <p className="mt-2 text-sm text-slate-600">{t(schoolId ? "school.help" : accountJoin ? "account.help" : "subtitle")}</p>
    {signedOut ? <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-slate-800">{t("session.signedOut")}</p> : null}
    <form autoComplete="off" onSubmit={e => { e.preventDefault(); if (!preview && !accountRequestPending && !requestRenewal) void request({ submit: true }); }} className="mt-4 grid gap-4 rounded-2xl border bg-white p-4 shadow-sm">
      {!schoolId ? codeInput("space-code", "spaceCode", code, setCode) : null}
      {accountJoin ? (
        <>
          {useAccount && accountUser?.email ? (
            <p className="m-0 break-all text-sm text-slate-600">{t("account.signedIn", { email: accountUser.email })}</p>
          ) : null}
          {accountRequestPending ? <div role="status" className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="m-0 font-semibold">{t("account.pending")}</p>
            <p className="m-0">{t("account.pendingHelp")}</p>
            <button type="button" disabled={busy} onClick={() => void request({ statusOnly: true })}
              className="min-h-10 font-semibold text-emerald-800 underline disabled:opacity-50">
              {t("approval.check")}
            </button>
          </div> : requestRenewal ? <div role="status" className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="m-0">{t(requestRenewal === "expired" ? "account.requestExpired" : "account.requestConfirmationRequired")}</p>
            <button type="button" disabled={busy || accountUser === undefined || checkingSchoolSession}
              onClick={() => void request({ submit: true, newRound: true })}
              className="min-h-11 rounded-xl bg-slate-950 px-3 py-3 font-semibold text-white disabled:opacity-50">
              {t("account.renewRequest")}
            </button>
          </div> : <button type="submit" disabled={busy || accountUser === undefined || checkingSchoolSession}
            className="rounded-xl bg-slate-950 px-3 py-3 font-semibold text-white disabled:opacity-50">
            {t(busy || checkingSignIn ? "actions.joining" : hasActiveSignIn ? "account.request" : "account.login")}
          </button>}
        </>
      ) : (
        <>
          {codeInput("student-code", "studentCode", studentCode, setStudentCode)}
          <p className="m-0 text-xs text-slate-600">{t("fields.studentCode.tip")}</p>
          {preview?.approvalRequired ? <div aria-live="polite" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="m-0 text-sm font-semibold">{t("approval.title")}</p>
        <p className="m-0 text-sm">{t(preview.requestState ? `approval.${preview.requestState}` : preview.expired ? "approval.expired" : waiting ? "approval.waiting" : "approval.description")}</p>
        {waiting ? <p className="m-0 font-mono text-3xl font-bold tracking-widest" aria-label={t("approval.codeLabel")}>{preview.approvalCode}</p> : null}
        <button type="button" disabled={busy} onClick={() => void request({ confirm: true, renew: Boolean(preview.expired || preview.renewRequired) })} className="rounded-xl bg-slate-950 px-3 py-3 font-semibold text-white disabled:opacity-50">
          {busy ? t("actions.checking") : t(waiting ? "approval.check" : preview.renewRequired || preview.expired ? "approval.renew" : "approval.request")}
        </button>
        <button type="button" disabled={busy} onClick={() => void cancelPreview()} className="ml-2 rounded-xl border bg-white px-3 py-3 text-sm">{t("confirmation.cancel")}</button>
      </div> : preview ? <div aria-live="polite" className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p className="m-0 text-sm font-semibold">{schoolId ? t("school.identity", { name: preview.displayName ?? "" }) : t("confirmation.identity", { name: preview.displayName ?? "", room: preview.title })}</p>
        {preview.switchRequired ? <p className="m-0 text-sm">{t("confirmation.switch", { name: preview.currentDisplayName ?? "" })}</p> : null}
        {preview.switchRequired && preview.signedInAccount ? <p className="m-0 text-sm">{t("confirmation.signOut")}</p> : null}
        <button type="button" disabled={busy} onClick={() => void request({ confirm: true, switchPupil: Boolean(preview.switchRequired) })} className="w-full rounded-xl bg-emerald-700 px-3 py-3 font-semibold text-white disabled:opacity-50">
          {busy ? t("actions.joining") : t("confirmation.continue", { name: preview.displayName ?? "" })}
        </button>
        <button type="button" disabled={busy} onClick={() => void cancelPreview()} className="w-full rounded-xl border bg-white px-3 py-2 text-sm">{t("confirmation.cancel")}</button>
          </div> : <button type="submit" disabled={busy || waitingForSchoolAuth} className="rounded-xl bg-slate-950 px-3 py-3 font-semibold text-white disabled:opacity-50">{t(busy ? "actions.checking" : schoolId ? "school.open" : "actions.check")}</button>}
        </>
      )}
      {error && !requestRenewal ? <p role="alert" className="m-0 text-sm text-red-700">{error}</p> : null}
      {recovery === "profile" && useAccount ? (
        <Link href={roomEntryHref(locale, code, accountJoin, openContent, "onboarding")}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-solid border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900">
          {t("account.completeProfile")}
        </Link>
      ) : null}
      {recovery === "provider" && !useAccount ? (
        <button type="button" disabled={busy} onClick={() => void switchSignIn()}
          className="min-h-11 rounded-xl border border-solid border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900">
          {t("actions.switchSignIn")}
        </button>
      ) : null}
      {recovery === "schoolAccount" ? (
        <button type="button" disabled={busy} onClick={() => void switchSignIn()}
          className="min-h-11 rounded-xl border border-solid border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900">
          {t("actions.switchSignIn")}
        </button>
      ) : null}
    </form>
    {hasActiveSignIn ? (
      <details className="mt-2">
        <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700">
          {t("actions.switchSignIn")}
        </summary>
        <div className="flex flex-wrap items-center gap-x-4">
          <button type="button" disabled={busy} onClick={() => void switchSignIn()}
            className="min-h-10 text-sm font-semibold text-emerald-800 underline disabled:opacity-50">
            {t(useAccount ? "account.switchAccount" : "account.login")}
          </button>
          {alternateEntry}
        </div>
      </details>
    ) : alternateEntry}
  </div>;
}
