"use client";

import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { SortSessionView } from "@/lib/live/sortSession";

export class SortClientError extends Error {
  constructor(public readonly code: string) { super(code); }
}

export async function sortApi(path: string, body?: unknown, host = false, signal?: AbortSignal): Promise<SortSessionView> {
  const headers: Record<string, string> = {};
  let requestUid: string | undefined;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (host) {
    const user = auth.currentUser;
    if (!user || user.isAnonymous) throw new SortClientError("login_required");
    requestUid = user.uid;
    headers.Authorization = "Bearer " + await user.getIdToken();
  }
  const response = await fetch(path, { method: body === undefined ? "GET" : "POST", cache: "no-store", credentials: "same-origin", headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
  const data = await response.json().catch(() => ({}));
  if (host && requestUid !== auth.currentUser?.uid) throw new SortClientError("login_required");
  if (!response.ok || !data.session) throw new SortClientError(typeof data.error === "string" ? data.error : "unavailable");
  return data.session as SortSessionView;
}

export function sortErrorCode(error: unknown): string {
  return error instanceof SortClientError ? error.code : "connection";
}

export function useSortSession(id: string, host: boolean) {
  const [session, setSession] = useState<SortSessionView | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const accept = useCallback((next: SortSessionView) => {
    setSession(previous => previous && previous.revision > next.revision ? previous : next);
    setError(""); setLoading(false);
  }, []);

  useEffect(() => {
    let active = true, pending = false, finished = false;
    const controller = new AbortController();
    const load = async () => {
      if (!active || pending || finished || (host && !auth.currentUser)) return;
      const actor = host ? auth.currentUser?.uid : undefined;
      pending = true;
      try {
        const next = await sortApi("/api/sort-sessions/" + encodeURIComponent(id) + (host ? "/host" : ""), undefined, host, controller.signal);
        if (active && (!host || actor === auth.currentUser?.uid)) { accept(next); finished = next.phase === "finished"; }
      } catch (failure) {
        if (active && (!host || actor === auth.currentUser?.uid)) {
          const code = sortErrorCode(failure);
          setError(code); setLoading(false);
          finished = ["not_allowed", "expired", "not_found"].includes(code);
        }
      } finally { pending = false; }
    };
    const unsubscribe = host ? onAuthStateChanged(auth, user => {
      if (!active) return;
      finished = false;
      if (!user || user.isAnonymous) { setSession(null); setError("login_required"); setLoading(false); }
      else void load();
    }) : () => {};
    if (!host) void load();
    const tick = () => { if (document.visibilityState === "visible") void load(); };
    const timer = window.setInterval(tick, 2000);
    document.addEventListener("visibilitychange", tick);
    return () => { active = false; controller.abort(); unsubscribe(); window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [id, host, accept]);

  return { session, error, loading, accept };
}
