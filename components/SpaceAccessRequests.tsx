"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import type { User } from "firebase/auth";

export type SpaceAccessRequest = { id: string; name: string; isAnon: boolean; expiresAt?: number };
export type SpaceAccessRequestStatus = "loading" | "ready" | "failed";
type NamedRequest = {
  id: string; name: string;
  requestState: "pending" | "expired" | "confirmation_required" | "unavailable";
  roundId?: string; revision?: number; expiresAt?: number;
};
type AccountOrPupilRequest = NamedRequest & { kind: "account" | "school-pupil" };
type RequestRow = SpaceAccessRequest & { kind: "code" } | AccountOrPupilRequest;

function isPending(row: RequestRow, now: number) {
  if (row.kind !== "code") return row.requestState === "pending";
  const expiry = expiryDate(row.expiresAt);
  return !expiry || expiry.getTime() > now;
}

function expiryDate(value: number | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function canDecideNamedRequest(row: NamedRequest) {
  return row.requestState === "pending" && typeof row.roundId === "string" && row.roundId.length > 0
    && Number.isSafeInteger(row.revision) && (row.revision ?? 0) > 0;
}

export default function SpaceAccessRequests({ spaceId, user, requests, showAccountRequests, codeRequestStatus = "ready", roomClosed = false }: {
  spaceId: string; user: User; requests: SpaceAccessRequest[]; showAccountRequests: boolean;
  codeRequestStatus?: SpaceAccessRequestStatus; roomClosed?: boolean;
}) {
  const t = useTranslations("teacherMembers.approval");
  const format = useFormatter();
  const now = useNow({ updateInterval: requests.some(row => row.expiresAt !== undefined) ? 8000 : undefined }).getTime();
  const sectionRef = useRef<HTMLElement>(null);
  const openedFromShortcut = useRef(false);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [namedRequests, setNamedRequests] = useState<AccountOrPupilRequest[]>([]);
  const [namedRequestStatus, setNamedRequestStatus] = useState<SpaceAccessRequestStatus>("loading");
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
    if (!showAccountRequests) return;
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading) return;
      loading = true;
      try {
        const token = await user.getIdToken();
        const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/invite-account?requests=1`, {
          headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
        });
        if (!response.ok) throw new Error("list_failed");
        const { requests, schoolRequests }: { requests: NamedRequest[]; schoolRequests?: NamedRequest[] } = await response.json();
        if (!controller.signal.aborted) {
          setNamedRequests([
            ...requests.map(row => ({ ...row, kind: "account" as const })),
            ...(schoolRequests ?? []).map(row => ({ ...row, kind: "school-pupil" as const })),
          ]);
          setNamedRequestStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) {
          setNamedRequests([]);
          setNamedRequestStatus("failed");
        }
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 8000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [spaceId, user, showAccountRequests]);

  async function decide(row: RequestRow, action: "approve" | "reject") {
    const { id, kind } = row;
    if (busy || (roomClosed && action === "approve")) return;
    if (row.kind !== "code" && !canDecideNamedRequest(row)) return;
    setBusy(id); setError(null);
    try {
      const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(id)}/access-request`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify(row.kind === "code" ? { action, confirmationCode: codes[id] ?? "" }
          : { action, kind, roundId: row.roundId, revision: row.revision }),
      });
      const data = await response.json();
      if (!response.ok) {
        const reason: Record<string, string> = {
          confirmation_mismatch: "wrongCode", request_expired: "expired", account_capacity_reached: "capacityReached",
          school_pupil_provider_disabled: "providerDisabled",
          request_changed: "changed", request_confirmation_required: "confirmationRequired", request_unavailable: "unavailable",
          request_temporarily_paused: "paused",
        };
        throw new Error(t(reason[data.error] ?? "failed"));
      }
      if (kind !== "code") setNamedRequests(current => current.filter(row => row.id !== id || row.kind !== kind));
      else setCodes(current => { const next = { ...current }; delete next[id]; return next; });
    } catch (cause) { setError(cause instanceof Error ? cause.message : t("failed")); }
    finally { setBusy(null); }
  }
  const rows: RequestRow[] = [
    ...(showAccountRequests ? namedRequests : []),
    ...requests.map(row => ({ ...row, kind: "code" as const })),
  ];
  rows.sort((a, b) => Number(isPending(b, now)) - Number(isPending(a, now)));
  const listLoading = (showAccountRequests && namedRequestStatus === "loading") || codeRequestStatus === "loading";
  const listError = showAccountRequests && namedRequestStatus === "failed" ? t("listFailed")
    : codeRequestStatus === "failed" ? t("codeListFailed") : null;
  const statusMessage = listLoading ? t("loading") : !listError && !rows.length ? t("empty") : null;

  return <section ref={sectionRef} id="access-requests" tabIndex={-1} aria-labelledby="access-requests-title"
    className={`mt-4 scroll-mt-6 rounded-2xl border px-4 py-3 ${rows.length ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"}`}>
    <h2 id="access-requests-title" className="m-0 text-lg font-semibold">{t("title")}</h2>
    {rows.length > 0 && <p className="mt-1 text-sm">{t("description")}</p>}
    {error || listError ? <p role="alert" className="mt-2 text-sm text-red-700">{error || listError}</p> : null}
    <p role="status" className={statusMessage ? "mb-0 mt-1 text-sm text-slate-600" : "sr-only"}>{statusMessage}</p>
    {rows.length ? <ul className="mt-3 list-none space-y-3 p-0">
      {rows.map(row => {
        const expiry = expiryDate(row.expiresAt);
        return <li key={`${row.kind}:${row.id}`} className="rounded-xl border bg-white p-3">
          <form onSubmit={event => { event.preventDefault(); void decide(row, "approve"); }}>
            <h3 className="font-semibold">{row.name || t(row.kind !== "code" && row.requestState !== "pending" ? "requestTitle" : "unknown")}</h3>
            <p className="text-xs text-slate-600">{t(row.kind === "code" ? row.isAnon ? "anonymous" : "account" : row.kind === "account" ? "studentAccount" : "schoolPupil")}</p>
            {expiry ? <p className="mt-1 text-xs text-slate-600">{t.rich("expiryDate", {
              date: format.dateTime(expiry, { dateStyle: "medium", timeStyle: "short" }),
              time: chunks => <time dateTime={expiry.toISOString()}>{chunks}</time>,
            })}</p> : null}
            {row.kind !== "code" && !canDecideNamedRequest(row) ? <p className="text-sm text-slate-700">
              {t(row.requestState === "expired" ? "expired" : row.requestState === "confirmation_required" ? "confirmationRequired" : "unavailable")}
            </p> : null}
            {row.kind === "code" ? <>
              <label htmlFor={`access-code-${row.id}`} className="mt-2 block text-sm">{t("codeLabel")}</label>
              <input id={`access-code-${row.id}`} inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} value={codes[row.id] ?? ""}
                onChange={event => setCodes(current => ({ ...current, [row.id]: event.target.value.replace(/[^0-9]/g, "") }))}
                disabled={busy !== null} className="mt-1 w-40 rounded-lg border px-2 py-2 font-mono" />
            </> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="submit" disabled={busy !== null || roomClosed || (row.kind !== "code" && !canDecideNamedRequest(row))} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("approve")}</button>
              <button type="button" disabled={busy !== null || (row.kind !== "code" && !canDecideNamedRequest(row))} onClick={() => void decide(row, "reject")} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">{t("reject")}</button>
            </div>
          </form>
        </li>;
      })}
    </ul> : null}
  </section>;
}
