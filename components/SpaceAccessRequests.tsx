"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { User } from "firebase/auth";

export type SpaceAccessRequest = { id: string; name: string; isAnon: boolean };
type AccountRequest = { id: string; name: string };
type RequestRow = SpaceAccessRequest & { kind: "code" } | AccountRequest & { kind: "account" };

export default function SpaceAccessRequests({ spaceId, user, requests, showAccountRequests }: {
  spaceId: string; user: User; requests: SpaceAccessRequest[]; showAccountRequests: boolean;
}) {
  const t = useTranslations("teacherMembers.approval");
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [accountRequests, setAccountRequests] = useState<AccountRequest[]>([]);
  const [listFailed, setListFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
        const { requests }: { requests: AccountRequest[] } = await response.json();
        if (!controller.signal.aborted) {
          setAccountRequests(requests);
          setListFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setAccountRequests([]);
          setListFailed(true);
        }
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 8000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [spaceId, user, showAccountRequests]);

  async function decide({ id, kind }: RequestRow, action: "approve" | "reject") {
    if (busy) return;
    setBusy(id); setError(null);
    try {
      const response = await fetch(`/api/teacher/spaces/${encodeURIComponent(spaceId)}/members/${encodeURIComponent(id)}/access-request`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify(kind === "account" ? { action, kind } : { action, confirmationCode: codes[id] ?? "" }),
      });
      const data = await response.json();
      if (!response.ok) {
        const reason: Record<string, string> = {
          confirmation_mismatch: "wrongCode", request_expired: "expired", account_capacity_reached: "capacityReached",
          school_pupil_provider_disabled: "providerDisabled",
        };
        throw new Error(t(reason[data.error] ?? "failed"));
      }
      if (kind === "account") setAccountRequests(current => current.filter(row => row.id !== id));
      else setCodes(current => { const next = { ...current }; delete next[id]; return next; });
    } catch (cause) { setError(cause instanceof Error ? cause.message : t("failed")); }
    finally { setBusy(null); }
  }
  const rows: RequestRow[] = [
    ...(showAccountRequests ? accountRequests.map(row => ({ ...row, kind: "account" as const })) : []),
    ...requests.map(row => ({ ...row, kind: "code" as const })),
  ];
  if (!showAccountRequests && !rows.length) return null;
  return <section aria-labelledby="access-requests-title" className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
    <h2 id="access-requests-title" className="text-lg font-semibold">{t("title")}</h2>
    <p className="mt-1 text-sm">{t("description")}</p>
    {error || listFailed ? <p role="alert" className="mt-2 text-sm text-red-700">{error || t("listFailed")}</p> : null}
    {rows.length ? <ul className="mt-3 space-y-3">
      {rows.map(row => <li key={`${row.kind}:${row.id}`} className="rounded-xl border bg-white p-3">
        <form onSubmit={event => { event.preventDefault(); void decide(row, "approve"); }}>
          <h3 className="font-semibold">{row.name || t("unknown")}</h3>
          <p className="text-xs text-slate-600">{t(row.kind === "account" ? "studentAccount" : row.isAnon ? "anonymous" : "account")}</p>
          {row.kind === "code" ? <>
            <label htmlFor={`access-code-${row.id}`} className="mt-2 block text-sm">{t("codeLabel")}</label>
            <input id={`access-code-${row.id}`} inputMode="numeric" autoComplete="off" required pattern="[0-9]{6}" maxLength={6} value={codes[row.id] ?? ""}
              onChange={event => setCodes(current => ({ ...current, [row.id]: event.target.value.replace(/[^0-9]/g, "") }))}
              disabled={busy !== null} className="mt-1 w-40 rounded-lg border px-2 py-2 font-mono" />
          </> : null}
          <div className="mt-2 flex gap-2">
            <button type="submit" disabled={busy !== null} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("approve")}</button>
            <button type="button" disabled={busy !== null} onClick={() => void decide(row, "reject")} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">{t("reject")}</button>
          </div>
        </form>
      </li>)}
    </ul> : !listFailed ? <p className="mt-2 text-sm">{t("empty")}</p> : null}
  </section>;
}
