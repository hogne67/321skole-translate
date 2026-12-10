"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

export type SpaceAccessRequest = { id: string; name: string; isAnon: boolean; expiresAt?: number };
export type SpaceAccessRequestStatus = "loading" | "ready" | "failed";

type NamedRequest = {
  id: string;
  name: string;
  requestState: "pending" | "expired" | "confirmation_required" | "unavailable";
  roundId?: string;
  revision?: number;
  expiresAt?: number;
};

export type AccountOrPupilRequest = NamedRequest & { kind: "account" | "school-pupil" };

export function admissionExpiryDate(value?: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isPendingCodeAdmission(request: { expiresAt?: number }, now: number) {
  const expiry = admissionExpiryDate(request.expiresAt);
  return !expiry || expiry.getTime() > now;
}

export function useNamedSpaceAdmissionRequests(spaceId: string, user: User, enabled: boolean) {
  const [rows, setRows] = useState<AccountOrPupilRequest[]>([]);
  const [status, setStatus] = useState<SpaceAccessRequestStatus>("loading");

  useEffect(() => {
    if (!enabled) return;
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
          setRows([
            ...requests.map(row => ({ ...row, kind: "account" as const })),
            ...(schoolRequests ?? []).map(row => ({ ...row, kind: "school-pupil" as const })),
          ]);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) {
          setRows([]);
          setStatus("failed");
        }
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 8000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [spaceId, user, enabled]);

  return { rows, setRows, status };
}
