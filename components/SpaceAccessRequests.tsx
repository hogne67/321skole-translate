"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import type { User } from "firebase/auth";
import { admissionExpiryDate, isPendingCodeAdmission, useNamedSpaceAdmissionRequests, type AccountOrPupilRequest, type SpaceAccessRequest, type SpaceAccessRequestStatus } from "@/lib/spaceAdmissionRequests.client";
import { requestPrivateTeacherPupilCode } from "./PrivateTeacherPupilCode";

export type { SpaceAccessRequest, SpaceAccessRequestStatus } from "@/lib/spaceAdmissionRequests.client";

type DeviceRequest = SpaceAccessRequest & { kind: "code" | "private-code" };
type RequestRow = DeviceRequest | AccountOrPupilRequest;

function isDeviceRequest(row: RequestRow): row is DeviceRequest {
  return row.kind === "code" || row.kind === "private-code";
}

function isPending(row: RequestRow, now: number) {
  return isDeviceRequest(row) ? isPendingCodeAdmission(row, now) : row.requestState === "pending";
}

function canDecideNamedRequest(row: AccountOrPupilRequest) {
  return row.requestState === "pending" && typeof row.roundId === "string" && row.roundId.length > 0
    && Number.isSafeInteger(row.revision) && (row.revision ?? 0) > 0;
}

export default function SpaceAccessRequests({ spaceId, user, requests, showAccountRequests, showPrivateCodeRequests = false, codeRequestStatus = "ready", roomClosed = false }: {
  spaceId: string; user: User; requests: SpaceAccessRequest[]; showAccountRequests: boolean;
  showPrivateCodeRequests?: boolean; codeRequestStatus?: SpaceAccessRequestStatus; roomClosed?: boolean;
}) {
  const t = useTranslations("teacherMembers.approval");
  const privateCopy = useTranslations("teacherMembers.privatePupilCode");
  const format = useFormatter();
  const now = useNow({ updateInterval: showPrivateCodeRequests || requests.some(row => row.expiresAt !== undefined) ? 8000 : undefined }).getTime();
  const sectionRef = useRef<HTMLElement>(null);
  const openedFromShortcut = useRef(false);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const { rows: namedRequests, setRows: setNamedRequests, status: namedRequestStatus } =
    useNamedSpaceAdmissionRequests(spaceId, user, showAccountRequests);
  const [privateRequests, setPrivateRequests] = useState<DeviceRequest[]>([]);
  const [privateRequestStatus, setPrivateRequestStatus] = useState<SpaceAccessRequestStatus>("loading");
  const privateListVersion = useRef(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || openedFromShortcut.current || window.location.hash !== "#access-requests") return;
    openedFromShortcut.current = true;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  }, []);

  useEffect(() => {
    if (!showPrivateCodeRequests) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading) return;
      loading = true;
      const version = privateListVersion.current;
      try {
        const data = await requestPrivateTeacherPupilCode<{ requests: { id: string; displayName: string; expiresAt: number }[] }>(
          user, new URLSearchParams({ spaceId }), { signal: controller.signal },
        );
        if (!controller.signal.aborted && version === privateListVersion.current) {
          setPrivateRequests(data.requests.map(row => ({ id: row.id, name: row.displayName, expiresAt: row.expiresAt, isAnon: true, kind: "private-code" })));
          setPrivateRequestStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted && version === privateListVersion.current) {
          setPrivateRequests([]);
          setPrivateRequestStatus("failed");
        }
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 8000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [spaceId, user, showPrivateCodeRequests]);

  async function decide(row: RequestRow, action: "approve" | "reject") {
    const { id, kind } = row;
    if (busy || (roomClosed && kind !== "private-code" && action === "approve")) return;
    if (!isDeviceRequest(row) && !canDecideNamedRequest(row)) return;
    const rowKey = `${kind}:${id}`;
    setBusy(rowKey); setError(null);
    const reason: Record<string, string> = {
      confirmation_mismatch: "wrongCode", request_expired: "expired", account_capacity_reached: "capacityReached",
      school_pupil_provider_disabled: "providerDisabled",
      request_changed: "changed", request_confirmation_required: "confirmationRequired", request_unavailable: "unavailable",
      request_temporarily_paused: "paused",
    };
    try {
      if (kind === "private-code") {
        await requestPrivateTeacherPupilCode(user, null, {
          method: "POST",
          body: JSON.stringify({ action, spaceId, requestId: id, confirmationCode: codes[rowKey] ?? "" }),
        });
        privateListVersion.current += 1;
        setPrivateRequests(current => current.filter(item => item.id !== id));
      } else {
        const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(id)}/access-request`, {
          method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
          body: JSON.stringify(isDeviceRequest(row) ? { action, confirmationCode: codes[rowKey] ?? "" }
            : { action, kind, roundId: row.roundId, revision: row.revision }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "failed");
      }
      if (isDeviceRequest(row)) setCodes(current => { const next = { ...current }; delete next[rowKey]; return next; });
      else setNamedRequests(current => current.filter(row => row.id !== id || row.kind !== kind));
    } catch (cause) { setError(t(reason[cause instanceof Error ? cause.message : ""] ?? "failed")); }
    finally { setBusy(null); }
  }
  const rows: RequestRow[] = [
    ...(showAccountRequests ? namedRequests : []),
    ...(showPrivateCodeRequests ? privateRequests : []),
    ...requests.map(row => ({ ...row, kind: "code" as const })),
  ];
  rows.sort((a, b) => Number(isPending(b, now)) - Number(isPending(a, now)));
  const listLoading = (showAccountRequests && namedRequestStatus === "loading") || codeRequestStatus === "loading"
    || (showPrivateCodeRequests && privateRequestStatus === "loading");
  const listError = showAccountRequests && namedRequestStatus === "failed" ? t("listFailed")
    : codeRequestStatus === "failed" || (showPrivateCodeRequests && privateRequestStatus === "failed") ? t("codeListFailed") : null;
  const statusMessage = listLoading ? t("loading") : !listError && !rows.length ? t("empty") : null;

  return <section ref={sectionRef} id="access-requests" tabIndex={-1} aria-labelledby="access-requests-title"
    className={`mt-4 scroll-mt-6 rounded-2xl border px-4 py-3 ${rows.length ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"}`}>
    <h2 id="access-requests-title" className="m-0 text-lg font-semibold">{t("title")}</h2>
    {rows.length > 0 && <p className="mt-1 text-sm">{t("description")}</p>}
    {error || listError ? <p role="alert" className="mt-2 text-sm text-red-700">{error || listError}</p> : null}
    <p role="status" className={statusMessage ? "mb-0 mt-1 text-sm text-slate-600" : "sr-only"}>{statusMessage}</p>
    {rows.length ? <ul className="mt-3 list-none space-y-3 p-0">
      {rows.map(row => {
        const expiry = admissionExpiryDate(row.expiresAt);
        const rowKey = `${row.kind}:${row.id}`;
        const inputId = `access-code-${rowKey}`;
        const canDecide = isDeviceRequest(row) || canDecideNamedRequest(row);
        return <li key={rowKey} className="rounded-xl border bg-white p-3">
          <form onSubmit={event => { event.preventDefault(); void decide(row, "approve"); }}>
            <h3 className="font-semibold">{row.name || t(!isDeviceRequest(row) && row.requestState !== "pending" ? "requestTitle" : "unknown")}</h3>
            <p className="text-xs text-slate-600">{row.kind === "private-code" ? privateCopy("requestType")
              : t(isDeviceRequest(row) ? row.isAnon ? "anonymous" : "account" : row.kind === "account" ? "studentAccount" : "schoolPupil")}</p>
            {expiry ? <p className="mt-1 text-xs text-slate-600">{t.rich("expiryDate", {
              date: format.dateTime(expiry, { dateStyle: "medium", timeStyle: "short" }),
              time: chunks => <time dateTime={expiry.toISOString()}>{chunks}</time>,
            })}</p> : null}
            {!isDeviceRequest(row) && !canDecide ? <p className="text-sm text-slate-700">
              {t(row.requestState === "expired" ? "expired" : row.requestState === "confirmation_required" ? "confirmationRequired" : "unavailable")}
            </p> : null}
            {isDeviceRequest(row) ? <>
              <label htmlFor={inputId} className="mt-2 block text-sm">{t("codeLabel")}</label>
              <input id={inputId} inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} value={codes[rowKey] ?? ""}
                onChange={event => setCodes(current => ({ ...current, [rowKey]: event.target.value.replace(/[^0-9]/g, "") }))}
                disabled={busy !== null} className="mt-1 w-40 rounded-lg border px-2 py-2 font-mono" />
            </> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="submit" disabled={busy !== null || (roomClosed && row.kind !== "private-code") || !canDecide} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("approve")}</button>
              <button type="button" disabled={busy !== null || !canDecide} onClick={() => void decide(row, "reject")} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">{t("reject")}</button>
            </div>
          </form>
        </li>;
      })}
    </ul> : null}
  </section>;
}
